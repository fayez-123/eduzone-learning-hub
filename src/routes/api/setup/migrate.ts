import { createFileRoute } from "@tanstack/react-router";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

/**
 * One-time setup endpoint: applies the reviewed gap-closing migration.
 *
 * It refuses to do anything once an admin exists, and refuses to run twice, so it
 * is inert after setup.
 *
 * The connection string is read from the first of these that the deployment sets:
 *   SUPABASE_DB_URL          - reserved secret Lovable populates for the built-in backend
 *   LOVABLE_DB_MIGRATION_URL - optional override if the owner adds one
 *   DATABASE_URL             - generic fallback
 * A `?sslmode=require` suffix is fine: the postgres client reads sslmode from the
 * connection string and negotiates TLS (required by Supabase).
 */
const CONNECTION_ENV_VARS = ["SUPABASE_DB_URL", "LOVABLE_DB_MIGRATION_URL", "DATABASE_URL"] as const;

function resolveConnection(): { url: string; variable: string } | null {
  for (const variable of CONNECTION_ENV_VARS) {
    const value = process.env[variable];
    if (typeof value === "string" && value.trim().length > 0) {
      return { url: value.trim(), variable };
    }
  }
  return null;
}

export const Route = createFileRoute("/api/setup/migrate")({
  server: {
    handlers: {
      GET: () => json({ ok: false, code: "post_only", error: "Use POST to run the setup migration." }, 405),
      POST: async () => {
        const connection = resolveConnection();
        if (!connection) {
          return json(
            {
              ok: false,
              code: "missing_env",
              error: `No database connection string is set for this deployment. Looked for ${CONNECTION_ENV_VARS.join(", ")}; the migration cannot run from here.`,
              checked: [...CONNECTION_ENV_VARS],
            },
            503,
          );
        }

        const [{ default: postgres }, migration] = await Promise.all([import("postgres"), import("@/lib/setup-migration.server")]);
        const statements = migration.splitSqlStatements(migration.MIGRATION_SQL);
        // prepare:false keeps this safe through a transaction-mode pooler; sslmode
        // in the connection string is honoured by the client itself.
        const sql = postgres(connection.url, { max: 1, prepare: false, idle_timeout: 5, connect_timeout: 20 });
        const via = connection.variable;

        try {
          const admins = await sql`select count(*)::int as count from public.user_roles where role = 'admin'`;
          const adminCount = Number((admins[0] as { count?: number } | undefined)?.count ?? 0);
          if (adminCount > 0) {
            return json(
              {
                ok: false,
                code: "admin_exists",
                error: "An admin account already exists, so the setup migration endpoint is closed.",
                connection_env: via,
              },
              409,
            );
          }

          await sql`create table if not exists public.schema_migrations (
            id text primary key,
            applied_at timestamptz not null default now()
          )`;
          const applied = await sql`select 1 from public.schema_migrations where id = ${migration.MIGRATION_ID} limit 1`;
          if (applied.length > 0) {
            return json({ ok: true, code: "already_applied", statements: statements.length, connection_env: via });
          }

          await sql.begin(async (tx) => {
            for (const statement of statements) {
              await tx.unsafe(statement);
            }
            await tx`insert into public.schema_migrations (id) values (${migration.MIGRATION_ID}) on conflict do nothing`;
          });

          return json({ ok: true, code: "applied", statements: statements.length, connection_env: via });
        } catch (error) {
          return json(
            {
              ok: false,
              code: "failed",
              error: error instanceof Error ? error.message : String(error),
              connection_env: via,
            },
            500,
          );
        } finally {
          await sql.end({ timeout: 5 });
        }
      },
    },
  },
});
