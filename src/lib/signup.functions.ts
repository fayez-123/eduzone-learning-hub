import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Student sign-up, done on the server so the account is usable immediately.
 *
 * Why: the project requires email confirmation (`mailer_autoconfirm: false` in the
 * Supabase auth settings), so `auth.signUp()` on the client leaves a brand-new
 * account unable to log in until the confirmation mail is clicked. Creating the
 * user with the admin API and `email_confirm: true` (the same call
 * `bootstrapAdmin` uses) removes that dependency: the visitor is created confirmed
 * and the client signs in with the password right after.
 *
 * A self-signup is always a student. The role delete below is a safety net for
 * projects whose `handle_new_user` trigger still grants the first user admin.
 */
const PHONE = /^\+?[0-9\s-]{8,16}$/;

const inputSchema = z.object({
  full_name: z.string().trim().min(3).max(100),
  phone: z.string().trim().regex(PHONE),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72),
});

export type RegisterStudentResult =
  | { ok: true; email: string }
  | { ok: false; code: "invalid" | "email_taken" | "rate_limited" | "unavailable" | "error"; error: string };

// Basic abuse guard. This is per server instance, so it blunts scripted sign-ups
// without blocking normal traffic; a real limit belongs at the edge.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
let windowStartedAt = 0;
let windowCount = 0;

function allowSignup(): boolean {
  const now = Date.now();
  if (now - windowStartedAt > WINDOW_MS) {
    windowStartedAt = now;
    windowCount = 0;
  }
  windowCount += 1;
  return windowCount <= MAX_PER_WINDOW;
}

export const registerStudent = createServerFn({ method: "POST" })
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<RegisterStudentResult> => {
    if (!allowSignup()) {
      return { ok: false, code: "rate_limited", error: "Too many sign-ups right now. Please try again in a minute." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    try {
      // Touching the client throws when the service role key is not configured.
      const probe = await supabaseAdmin.from("user_roles").select("id", { head: true, count: "exact" }).limit(1);
      if (probe.error) throw probe.error;
    } catch {
      return { ok: false, code: "unavailable", error: "server sign-up is not configured" };
    }

    const email = data.email;
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name, phone: data.phone },
    });

    if (error || !created.user) {
      const message = (error?.message ?? "").toLowerCase();
      if (message.includes("already") || message.includes("registered") || message.includes("exists")) {
        // The account exists. If it was created while email confirmation was on it
        // is still unconfirmed, so the owner cannot log in at all. Confirming it
        // here lets them in with their own password; the password is never touched
        // and the client still has to sign in successfully.
        const state = await confirmExistingAccount(email);
        if (state === "confirmed_now") return { ok: true, email };
        return { ok: false, code: "email_taken", error: "email already registered" };
      }
      return { ok: false, code: "error", error: error?.message ?? "could not create the account" };
    }

    const userId = created.user.id;

    // A fresh self-signup is a student, never an admin.
    await supabaseAdmin.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId, role: "student" }, { onConflict: "user_id,role", ignoreDuplicates: true });

    // The trigger normally creates the profile; this keeps it correct if it does not.
    await supabaseAdmin
      .from("profiles")
      .upsert({ id: userId, full_name: data.full_name, phone: data.phone }, { onConflict: "id" });

    return { ok: true, email };
  });

/** Finds an account by email; confirms it only when it never was. */
async function confirmExistingAccount(email: string): Promise<"confirmed_now" | "already_confirmed" | "missing"> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const target = email.toLowerCase();
  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) return "missing";
    const match = data.users.find((u) => (u.email ?? "").toLowerCase() === target);
    if (match) {
      if (match.email_confirmed_at) return "already_confirmed";
      const { error: confirmError } = await supabaseAdmin.auth.admin.updateUserById(match.id, { email_confirm: true });
      if (confirmError) return "missing";
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: match.id, role: "student" }, { onConflict: "user_id,role", ignoreDuplicates: true });
      return "confirmed_now";
    }
    if (data.users.length < 200) return "missing";
  }
  return "missing";
}
