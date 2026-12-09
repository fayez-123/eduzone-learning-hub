import { createFileRoute } from "@tanstack/react-router";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

const ADMIN_USERNAME = "nada";
const ADMIN_EMAIL = `${ADMIN_USERNAME}@eduzone.academy`;
const ADMIN_TEMP_PASSWORD = "nada1234";

/**
 * One-time setup endpoint for the academy owner.
 *
 * It creates the administrator account server-side with the service role key, so
 * the credentials never live in client code, and it makes the public "media"
 * storage bucket that the admin dashboard uploads images into.
 *
 * It is self-closing: once the administrator account exists this endpoint only
 * reports that fact and changes nothing, so it cannot be used later to reset the
 * password or to hand out admin rights.
 */
export const Route = createFileRoute("/api/setup/admin")({
  server: {
    handlers: {
      GET: () => json({ ok: false, code: "post_only", error: "Use POST to create the administrator account." }, 405),
      POST: async ({ request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        let password = ADMIN_TEMP_PASSWORD;
        try {
          const body = (await request.json()) as { password?: unknown } | null;
          if (body && typeof body.password === "string" && body.password.length >= 8) {
            password = body.password;
          }
        } catch {
          // no body, keep the default
        }

        try {
          const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
          if (listError) {
            return json({ ok: false, code: "failed", error: listError.message }, 500);
          }

          const existing = list.users.find((u) => (u.email ?? "").toLowerCase() === ADMIN_EMAIL);
          if (existing) {
            return json(
              {
                ok: false,
                code: "already_created",
                error: `The administrator account ${ADMIN_EMAIL} already exists, so this endpoint is closed.`,
              },
              409,
            );
          }

          const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
            email: ADMIN_EMAIL,
            password,
            email_confirm: true,
            user_metadata: { full_name: ADMIN_USERNAME },
          });
          if (createError || !created.user) {
            return json({ ok: false, code: "failed", error: createError?.message ?? "could not create the user" }, 500);
          }

          const userId = created.user.id;

          const { error: roleError } = await supabaseAdmin
            .from("user_roles")
            .insert({ user_id: userId, role: "admin" });
          if (roleError) {
            return json({ ok: false, code: "failed", error: `user created but the admin role failed: ${roleError.message}` }, 500);
          }

          await supabaseAdmin
            .from("profiles")
            .upsert({ id: userId, full_name: ADMIN_USERNAME, must_change_password: true }, { onConflict: "id" });

          let bucket: string;
          const { data: existingBucket } = await supabaseAdmin.storage.getBucket("media");
          if (existingBucket) {
            bucket = "media already existed";
          } else {
            const { error: bucketError } = await supabaseAdmin.storage.createBucket("media", { public: true });
            bucket = bucketError ? `media bucket failed: ${bucketError.message}` : "media bucket created";
          }

          return json({
            ok: true,
            code: "created",
            email: ADMIN_EMAIL,
            must_change_password: true,
            bucket,
          });
        } catch (error) {
          return json({ ok: false, code: "failed", error: error instanceof Error ? error.message : String(error) }, 500);
        }
      },
    },
  },
});
