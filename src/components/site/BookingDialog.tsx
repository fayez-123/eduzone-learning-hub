import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { z } from "zod";
import { CheckCircle2, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { coursesQuery, offersQuery } from "@/lib/queries";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { GOVERNORATES } from "@/lib/governorates";
import { savePendingBooking } from "@/lib/pending-booking";
import { Field, NativeSelect } from "./fields";

const phoneRe = /^\+?[0-9\s-]{8,16}$/;

export function BookingDialog({ open, onOpenChange, initialCourseId, initialOfferId }: { open: boolean; onOpenChange: (o: boolean) => void; initialCourseId?: string; initialOfferId?: string }) {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { data: courses = [] } = useQuery({ ...coursesQuery, enabled: open });
  const { data: offers = [] } = useQuery({ ...offersQuery, enabled: open });
  const empty = { student_name: "", parent_name: "", phone: "", whatsapp: "", email: "", age: "", governorate: "", course_id: "", level: "", schedule: "", notes: "", offer_id: "" };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDone(false); setErrors({});
    setF({ ...empty, course_id: initialCourseId ?? "", offer_id: initialOfferId ?? "", email: user?.email ?? "" });
    if (user) {
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
        if (data) setF((p) => ({ ...p, student_name: p.student_name || (data.full_name ?? ""), phone: p.phone || (data.phone ?? ""), whatsapp: p.whatsapp || (data.whatsapp ?? ""), governorate: p.governorate || (data.governorate ?? ""), age: p.age || (data.age ? String(data.age) : "") }));
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialCourseId, initialOfferId, user]);

  const course = courses.find((c) => c.id === f.course_id);
  const courseOffers = useMemo(() => offers.filter((o) => !o.course_id || o.course_id === f.course_id), [offers, f.course_id]);

  const schema = z.object({
    student_name: z.string().trim().min(3, t("err_short")).max(100),
    parent_name: z.string().trim().max(100),
    phone: z.string().trim().regex(phoneRe, t("err_phone")),
    whatsapp: z.string().trim().regex(phoneRe, t("err_phone")),
    email: z.union([z.literal(""), z.string().trim().email(t("err_email")).max(255)]),
    age: z.string().regex(/^\d{1,2}$/, t("required")),
    governorate: z.string().min(1, t("required")),
    course_id: z.string().min(1, t("required")),
    level: z.string().min(1, t("required")),
    schedule: z.string().min(1, t("required")),
    notes: z.string().max(1000),
    offer_id: z.string(),
  });

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  // Guests are sent to login/signup: keep the course they picked so the dialog
  // reopens with it once they are inside.
  function rememberPending() {
    const courseId = initialCourseId || f.course_id;
    const offerId = initialOfferId || f.offer_id;
    savePendingBooking({ ...(courseId ? { course_id: courseId } : {}), ...(offerId ? { offer_id: offerId } : {}) });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = schema.safeParse(f);
    if (!r.success) {
      const errs: Record<string, string> = {};
      for (const i of r.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs);
      return;
    }
    setErrors({});
    setBusy(true);
    const d = r.data;
    const { error } = await supabase.from("bookings").insert({
      student_name: d.student_name, parent_name: d.parent_name || null, phone: d.phone, whatsapp: d.whatsapp,
      email: d.email || null, age: Number(d.age), governorate: d.governorate, course_id: d.course_id, level: d.level,
      schedule: d.schedule, notes: d.notes || null, offer_id: d.offer_id || null, user_id: user?.id ?? null,
    });
    setBusy(false);
    if (error) { toast.error(t("err_generic")); return; }
    setDone(true);
  }

  const levels = course?.levels.length ? course.levels : ["beginner", "intermediate", "advanced"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        {!user ? (
          <div className="py-10 text-center">
            <LogIn className="mx-auto h-14 w-14 text-primary" />
            <h3 className="mt-4 text-2xl font-bold">{t("booking_login_required")}</h3>
            <p className="mt-2 text-muted-foreground">{t("booking_account_hint")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild className="bg-gradient-gold text-primary-foreground hover:opacity-90">
                <Link to="/login" onClick={() => { rememberPending(); onOpenChange(false); }}>{t("nav_login")}</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/signup" onClick={() => { rememberPending(); onOpenChange(false); }}>{t("nav_signup")}</Link>
              </Button>
            </div>
          </div>
        ) : done ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-16 w-16 text-success" />
            <h3 className="mt-4 text-2xl font-bold">{t("booking_done")}</h3>
            <p className="mt-2 text-muted-foreground">{t("booking_done_d")}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t("booking_note")}</p>
            <Button className="mt-6" onClick={() => onOpenChange(false)}>{t("close")}</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">{t("booking_title")}</DialogTitle>
              <DialogDescription>{t("booking_note")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Field label={t("f_course")} required error={errors["course_id"]} className="sm:col-span-2">
                <NativeSelect value={f.course_id} onChange={(e) => setF((p) => ({ ...p, course_id: e.target.value, level: "", offer_id: "" }))}>
                  <option value="">{t("select")}</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.icon} {pick(c, "title", lang)}</option>)}
                </NativeSelect>
              </Field>
              <Field label={t("f_student")} required error={errors["student_name"]}><Input value={f.student_name} onChange={set("student_name")} maxLength={100} /></Field>
              <Field label={t("f_parent")}><Input value={f.parent_name} onChange={set("parent_name")} maxLength={100} /></Field>
              <Field label={t("f_phone")} required error={errors["phone"]}><Input dir="ltr" inputMode="tel" value={f.phone} onChange={set("phone")} /></Field>
              <Field label={t("f_whatsapp")} required error={errors["whatsapp"]}><Input dir="ltr" inputMode="tel" value={f.whatsapp} onChange={set("whatsapp")} /></Field>
              <Field label={t("f_email_opt")} error={errors["email"]}><Input dir="ltr" type="email" value={f.email} onChange={set("email")} /></Field>
              <Field label={t("f_age")} required error={errors["age"]}><Input inputMode="numeric" value={f.age} onChange={set("age")} maxLength={2} /></Field>
              <Field label={t("f_gov")} required error={errors["governorate"]}>
                <NativeSelect value={f.governorate} onChange={set("governorate")}>
                  <option value="">{t("select")}</option>
                  {GOVERNORATES.map(([ar, en]) => <option key={en} value={en}>{lang === "ar" ? ar : en}</option>)}
                  <option value="Outside Egypt">{t("outside_egypt")}</option>
                </NativeSelect>
              </Field>
              <Field label={t("f_level")} required error={errors["level"]}>
                <NativeSelect value={f.level} onChange={set("level")}>
                  <option value="">{t("select")}</option>
                  {levels.map((l) => <option key={l} value={l}>{t(l as TKey)}</option>)}
                </NativeSelect>
              </Field>
              <Field label={t("f_schedule")} required error={errors["schedule"]}>
                <NativeSelect value={f.schedule} onChange={set("schedule")}>
                  <option value="">{t("select")}</option>
                  {(["sch_morning", "sch_afternoon", "sch_evening", "sch_weekend"] as const).map((s) => <option key={s} value={s.replace("sch_", "")}>{t(s)}</option>)}
                </NativeSelect>
              </Field>
              {courseOffers.length > 0 && (
                <Field label={t("f_offer")}>
                  <NativeSelect value={f.offer_id} onChange={set("offer_id")}>
                    <option value="">{t("no_offer")}</option>
                    {courseOffers.map((o) => <option key={o.id} value={o.id}>{pick(o, "title", lang)}</option>)}
                  </NativeSelect>
                </Field>
              )}
              <Field label={t("f_notes")} className="sm:col-span-2"><Textarea value={f.notes} onChange={set("notes")} maxLength={1000} rows={3} /></Field>
              <Button type="submit" size="lg" disabled={busy} className="sm:col-span-2 bg-gradient-gold text-primary-foreground hover:opacity-90">
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> {t("sending")}</> : t("submit_booking")}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
