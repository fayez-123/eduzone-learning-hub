/**
 * Keeps the booking a guest was filling while they go and create an account.
 *
 * The booking dialog refuses guests, so the course (and offer) they picked is
 * stashed in sessionStorage before they leave for /signup or /login, and the
 * dashboard reopens the dialog with it once they are in. Session storage, not
 * local: it belongs to this visit and expires on its own.
 */
const KEY = "eduzone_pending_booking";
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export type PendingBooking = { course_id?: string; offer_id?: string; at: number };

export function savePendingBooking(value: { course_id?: string; offer_id?: string }) {
  if (!value.course_id && !value.offer_id) return;
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...value, at: Date.now() }));
  } catch {
    // private mode or storage disabled: nothing to do, the visitor just books again
  }
}

export function takePendingBooking(): PendingBooking | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as Partial<PendingBooking> | null;
    if (!parsed || typeof parsed.at !== "number") return null;
    if (Date.now() - parsed.at > MAX_AGE_MS) return null;
    if (!parsed.course_id && !parsed.offer_id) return null;
    return parsed as PendingBooking;
  } catch {
    return null;
  }
}
