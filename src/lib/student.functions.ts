import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Lets a signed-in student cancel their own booking.
 *
 * RLS only lets admins update bookings, so this runs on the server with the
 * service role, but it always scopes the update to the caller's own user_id and
 * to statuses that are still cancellable.
 */
export const cancelMyBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .in("status", ["pending", "confirmed", "contacted"])
      .select("id");
    if (error) return { ok: false, error: error.message };
    if (!rows || rows.length === 0) return { ok: false, error: "not_cancellable" };
    return { ok: true, error: null };
  });
