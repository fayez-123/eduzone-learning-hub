import { createFileRoute } from "@tanstack/react-router";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

/**
 * One-time setup endpoint: applies the reviewed gap-closing migration.
 *
 * It refuses to do anything once an admin exists, and refuses to run twice, so it
 * is inert after setup. Requires LOVABLE_DB_MIGRATION_URL (a direct Postgres
 * connection string) in the deployed environment; there is no SQL console on the
 * managed database.
 */
export const Route = createFileRoute("/api/setup/migrate")({
  server: {
    handlers: {
      GET: () => json({ ok: false, code: "post_only", error: "Use POST to run the setup migration." }, 405),
      POST: async () => {
        const connectionString = process.env["LOVABLE_DB_MIGRATION_URL"];
        if (!connectionString) {
          return json(
            {
              ok: false,
              code: "missing_env",
              error: "LOVABLE_DB_MIGRATION_URL is not set for this deployment, so the migration cannot run from here.",
            },
            503,
          );
        }

        const [{ default: postgres }, migration] = await Promise.all([import("postgres"), import("@/lib/setup-migration.server")]);
        const statements = migration.splitSqlStatements(migration.MIGRATION_SQL);
        const sql = postgres(connectionString, { max: 1, prepare: false, idle_timeout: 5, connect_timeout: 20 });

        try {
          const admins = await sql`select count(*)::int as count from public.user_roles where role = 'admin'`;
          const adminCount = Number((admins[0] as { count?: number } | undefined)?.count ?? 0);
          if (adminCount > 0) {
            return json(
              {
                ok: false,
                code: "admin_exists",
                error: "An admin account already exists, so the setup migration endpoint is closed.",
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
            return json({ ok: true, code: "already_applied", statements: statements.length });
          }

          await sql.begin(async (tx) => {
            for (const statement of statements) {
              await tx.unsafe(statement);
            }
            await tx`insert into public.schema_migrations (id) values (${migration.MIGRATION_ID}) on conflict do nothing`;
          });

          return json({ ok: true, code: "applied", statements: statements.length });
        } catch (error) {
          return json(
            { ok: false, code: "failed", error: error instanceof Error ? error.message : String(error) },
            500,
          );
        } finally {
          await sql.end({ timeout: 5 });
        }
      },
    },
  },
});
