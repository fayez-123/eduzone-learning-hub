import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// One-time bootstrap: creates the first administrator only while no admin exists.
export const bootstrapAdmin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ username: z.string().min(2).max(40), password: z.string().min(4).max(72) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) > 0) return { ok: false, error: "admin exists" };
    const email = `${data.username.toLowerCase()}@eduzone.academy`;
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({ email, password: data.password, email_confirm: true, user_metadata: { full_name: data.username } });
    if (error || !created.user) return { ok: false, error: error?.message ?? "failed" };
    await supabaseAdmin.from("user_roles").insert({ user_id: created.user.id, role: "admin" });
    await supabaseAdmin.from("profiles").update({ must_change_password: true }).eq("id", created.user.id);
    return { ok: true, error: null };
  });
