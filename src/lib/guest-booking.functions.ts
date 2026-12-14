import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Guest booking: a visitor books a course by typing their own details, with no
 * account and no sign-in.
 *
 * The insert runs on the server with the service role because the `bookings`
 * table deliberately refuses anonymous inserts (RLS), and nobody outside the
 * academy may read other people's bookings. The server also forces the safe
 * shape of a new row: status `pending`, `payment_status` `unpaid`, no internal
 * notes, no owner account, and a course that actually exists.
 */
const PHONE = /^\+?[0-9\s-]{8,16}$/;

const inputSchema = z.object({
  student_name: z.string().trim().min(3).max(100),
  parent_name: z.string().trim().max(100).optional(),
  phone: z.string().trim().regex(PHONE),
  whatsapp: z.string().trim().regex(PHONE),
  email: z.union([z.literal(""), z.string().trim().email().max(255)]).optional(),
  age: z.coerce.number().int().min(3).max(99),
  governorate: z.string().trim().min(1).max(100),
  course_id: z.string().uuid(),
  level: z.string().trim().min(1).max(50),
  schedule: z.string().trim().min(1).max(50),
  notes: z.string().trim().max(1000).optional(),
  offer_id: z.union([z.literal(""), z.string().uuid()]).optional(),
});

export type GuestBookingResult =
  | { ok: true; id: string }
  | { ok: false; code: "invalid" | "rate_limited" | "unavailable" | "error"; error: string };

// Abuse controls for a public write endpoint.
//
// 1. Per client: 5 booking attempts per 30 minutes (a family booking for two or
//    three children still fits comfortably). The key is the forwarded client IP
//    when the platform provides one.
// 2. Per instance: a coarse ceiling so a distributed script still cannot flood a
//    single server process.
// 3. Per phone number, checked against the table itself: at most 6 bookings in 24
//    hours, and the exact same request (phone + course + student) within 10
//    minutes is treated as a resubmission and returns the existing booking
//    instead of creating a duplicate.
const CLIENT_WINDOW_MS = 30 * 60_000;
const MAX_PER_CLIENT = 5;
const MAX_PER_INSTANCE_WINDOW = 60_000;
const MAX_PER_INSTANCE = 40;
const MAX_PER_PHONE_PER_DAY = 6;
const DUPLICATE_WINDOW_MS = 10 * 60_000;

const clients = new Map<string, { started: number; count: number }>();
let instanceStarted = 0;
let instanceCount = 0;

function clientKey(headers: Headers): string {
  const forwarded = headers.get("cf-connecting-ip") || headers.get("x-real-ip") || headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim();
  return ip && ip.length <= 60 ? ip : "unknown";
}

function allowClient(key: string): boolean {
  const now = Date.now();
  if (now - instanceStarted > MAX_PER_INSTANCE_WINDOW) {
    instanceStarted = now;
    instanceCount = 0;
  }
  instanceCount += 1;
  if (instanceCount > MAX_PER_INSTANCE) return false;

  const entry = clients.get(key);
  if (!entry || now - entry.started > CLIENT_WINDOW_MS) {
    clients.set(key, { started: now, count: 1 });
    if (clients.size > 2000) clients.clear();
    return true;
  }
  entry.count += 1;
  return entry.count <= MAX_PER_CLIENT;
}

export const createGuestBooking = createServerFn({ method: "POST" })
  .inputValidator((input) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<GuestBookingResult> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    if (!allowClient(clientKey(getRequest().headers))) {
      return { ok: false, code: "rate_limited", error: "Too many requests right now. Please try again later." };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    try {
      // Touching the client throws when the service role key is not configured.
      const probe = await supabaseAdmin.from("courses").select("id", { head: true, count: "exact" }).limit(1);
      if (probe.error) throw probe.error;
    } catch {
      return { ok: false, code: "unavailable", error: "booking is not configured on the server" };
    }

    // The course must exist and be visible on the public site.
    const { data: course, error: courseError } = await supabaseAdmin
      .from("courses")
      .select("id")
      .eq("id", data.course_id)
      .eq("is_active", true)
      .maybeSingle();
    if (courseError) return { ok: false, code: "error", error: courseError.message };
    if (!course) return { ok: false, code: "invalid", error: "unknown course" };

    // Per-phone ceilings, read from the table so they survive a restart.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recent, error: recentError } = await supabaseAdmin
      .from("bookings")
      .select("id, course_id, student_name, created_at")
      .eq("phone", data.phone)
      .gte("created_at", since);
    if (recentError) return { ok: false, code: "error", error: recentError.message };
    const rows = recent ?? [];
    if (rows.length >= MAX_PER_PHONE_PER_DAY) {
      return { ok: false, code: "rate_limited", error: "Too many bookings from this number today." };
    }
    const duplicate = rows.find(
      (r) =>
        r.course_id === data.course_id &&
        (r.student_name ?? "").trim() === data.student_name &&
        Date.now() - new Date(r.created_at).getTime() < DUPLICATE_WINDOW_MS,
    );
    if (duplicate) return { ok: true, id: duplicate.id };

    const { data: created, error } = await supabaseAdmin
      .from("bookings")
      .insert({
        user_id: null,
        student_name: data.student_name,
        parent_name: data.parent_name || null,
        phone: data.phone,
        whatsapp: data.whatsapp,
        email: data.email || null,
        age: data.age,
        governorate: data.governorate,
        course_id: data.course_id,
        offer_id: data.offer_id || null,
        level: data.level,
        schedule: data.schedule,
        notes: data.notes || null,
        status: "pending",
        payment_status: "unpaid",
      })
      .select("id")
      .single();

    if (error || !created) return { ok: false, code: "error", error: error?.message ?? "could not save the booking" };
    return { ok: true, id: created.id };
  });
