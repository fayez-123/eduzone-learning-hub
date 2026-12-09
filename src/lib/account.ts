import { supabase } from "@/integrations/supabase/client";

/**
 * Clears profiles.must_change_password after supabase.auth.updateUser({ password }) resolves.
 *
 * Prefers the complete_password_change() RPC: the setup migration adds it together with a
 * trigger that stops a student from clearing the flag with a plain profile update. On a
 * database where the RPC is not installed yet, it falls back to the direct update.
 */
export async function completePasswordChange(userId: string): Promise<void> {
  const client = supabase as unknown as { rpc: (fn: string) => Promise<{ error: { message: string } | null }> };
  const { error } = await client.rpc("complete_password_change");
  if (!error) return;
  await supabase.from("profiles").update({ must_change_password: false }).eq("id", userId);
}
