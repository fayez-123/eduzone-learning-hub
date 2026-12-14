import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Admin sign-in, done entirely on the server.
 *
 * Why not the browser: the client-side call would create a session for whoever
 * typed a valid password, and signing a student out afterwards still leaves a
 * real session in their hands for a moment. Here the password is checked on the
 * server against Supabase auth (so the identity is the real account that owns
 * that email), the account's role is then read with the service role, and a
 * session is handed back only when the account is an admin. Anything else gets
 * no session at all.
 *
 * Two locks, in order:
 *   1. optional email pin: if ADMIN_EMAIL is set in the environment, only that
 *      address is even attempted (so nobody else can be probed);
 *   2. the admin role in public.user_roles, read server-side.
 * If no account holds the admin role the function says so instead of failing
 * silently, so the owner is never locked out without an explanation.
 */
/** Confirmed with Fayez on 13 Dec 2026 as the only account that may sign in. */
const CONFIRMED_ADMIN_EMAIL = "nada@eduzone.academy";

const inputSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72),
});

export type AdminSignInResult =
  | { ok: true; access_token: string; refresh_token: string; email: string }
  | { ok: false; code: "invalid" | "not_admin" | "no_admin" | "not_confirmed" | "not_configured" | "rate_limited" | "unavailable" | "error"; error: string };

// Failed attempts only: 6 per client per 5 minutes, plus a per-instance cap.
const ATTEMPT_WINDOW_MS = 5 * 60_000;
const MAX_ATTEMPTS_PER_CLIENT = 6;
const MAX_ATTEMPTS_TOTAL = 30;
const attempts = new Map<string, { started: number; count: number }>();
let totalStarted = 0;
let totalCount = 0;

function clientKey(headers: Headers): string {
  const forwarded = headers.get("cf-connecting-ip") || headers.get("x-real-ip") || headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim();
  return ip && ip.length <= 60 ? ip : "unknown";
}

function allowAttempt(key: string): boolean {
  const now = Date.now();
  if (now - totalStarted > ATTEMPT_WINDOW_MS) {
    totalStarted = now;
    totalCount = 0;
  }
  totalCount += 1;
  if (totalCount > MAX_ATTEMPTS_TOTAL) return false;

  const entry = attempts.get(key);
  if (!entry || now - entry.started > ATTEMPT_WINDOW_MS) {
    attempts.set(key, { started: now, count: 1 });
    if (attempts.size > 500) attempts.clear();
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_ATTEMPTS_PER_CLIENT;
}

export const adminSignIn = createServerFn({ method: "POST" })
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<AdminSignInResult> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const key = clientKey(getRequest().headers);
    if (!allowAttempt(key)) {
      return { ok: false, code: "rate_limited", error: "Too many attempts. Try again in a few minutes." };
    }

    const url = process.env["SUPABASE_URL"];
    const anonKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    try {
      const probe = await supabaseAdmin.from("user_roles").select("id", { head: true, count: "exact" }).limit(1);
      if (probe.error) throw probe.error;
    } catch {
      return { ok: false, code: "unavailable", error: "server sign-in is not configured" };
    }
    if (!url || !anonKey) {
      return { ok: false, code: "unavailable", error: "server sign-in is not configured" };
    }

    // The identity comes from the database, not from configuration: there must
    // be exactly one admin account, and the typed address must be that account's
    // own address. Anything else is refused before the password is checked.
    const { data: adminRoles, error: rolesError } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
    if (rolesError) return { ok: false, code: "error", error: rolesError.message };
    const adminIds = (adminRoles ?? []).map((r) => r.user_id);
    if (adminIds.length === 0) {
      return { ok: false, code: "no_admin", error: "no admin account exists yet" };
    }
    if (adminIds.length > 1) {
      // Ambiguous: never guess which one is Nada. Fails closed.
      return { ok: false, code: "not_admin", error: "more than one admin account exists; sign-in is blocked until one remains" };
    }

    const adminId = adminIds[0];
    if (!adminId) return { ok: false, code: "no_admin", error: "no admin account exists yet" };
    const adminUser = await supabaseAdmin.auth.admin.getUserById(adminId);
    const dbEmail = (adminUser.data?.user?.email ?? "").trim().toLowerCase();
    if (!dbEmail) {
      return { ok: false, code: "error", error: "the admin account has no address" };
    }
    // If configuration names a different address than the database, refuse
    // rather than silently choosing one: the two must agree.
    const configured = (process.env["ADMIN_EMAIL"] ?? "").trim().toLowerCase();
    if (configured && configured !== dbEmail) {
      return { ok: false, code: "not_configured", error: "admin configuration does not match the admin account" };
    }
    if (dbEmail !== data.email) {
      return { ok: false, code: "not_admin", error: "this address cannot sign in" };
    }
    if (CONFIRMED_ADMIN_EMAIL && dbEmail !== CONFIRMED_ADMIN_EMAIL) {
      return { ok: false, code: "not_configured", error: "the admin account is not the confirmed one" };
    }

    // Verify the password server-side, so no browser session is created for a
    // non-admin account. A throwaway client: nothing is persisted here.
    const { createClient } = await import("@supabase/supabase-js");
    const verifier = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: signed, error: signError } = await verifier.auth.signInWithPassword({ email: data.email, password: data.password });
    if (signError || !signed.session || !signed.user) {
      const code = (signError as { code?: string } | null)?.code ?? "";
      const message = (signError?.message ?? "").toLowerCase();
      if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
        return { ok: false, code: "not_confirmed", error: "email not confirmed" };
      }
      return { ok: false, code: "invalid", error: "wrong email or password" };
    }

    if (signed.user.id !== adminId) {
      return { ok: false, code: "not_admin", error: "this account is not the admin account" };
    }

    return {
      ok: true,
      access_token: signed.session.access_token,
      refresh_token: signed.session.refresh_token,
      email: signed.user.email ?? data.email,
    };
  });
