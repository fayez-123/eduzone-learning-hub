import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, MessageCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import { adminCoursesQuery, type Booking } from "@/lib/queries";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { waLink } from "@/lib/contact";
import { AdminSection, ConfirmDelete, EmptyState, TableWrap, tdCls, thCls } from "./parts";

const STATUSES: Booking["status"][] = ["pending", "confirmed", "contacted", "enrolled", "cancelled"];
const STATUS_KEY: Record<Booking["status"], TKey> = {
  pending: "st_pending",
  confirmed: "st_confirmed",
  contacted: "st_contacted",
  enrolled: "st_enrolled",
  cancelled: "st_cancelled",
};
const PAYMENTS: { value: string; key: TKey }[] = [
  { value: "unpaid", key: "a_unpaid" },
  { value: "paid", key: "a_paid" },
  { value: "partial", key: "a_partial" },
];

type AdminBooking = Booking & { courses: { slug: string; title_ar: string; title_en: string } | null };

function csvCell(value: unknown): string {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function BookingsAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-bookings"],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("bookings")
        .select("*, courses(slug,title_ar,title_en)")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return rows as AdminBooking[];
    },
  });
  const { data: courses = [] } = useQuery(adminCoursesQuery);
  const [q, setQ] = useState("");
  const [courseId, setCourseId] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [detail, setDetail] = useState<AdminBooking | null>(null);
  const [form, setForm] = useState({ status: "pending", payment_status: "unpaid", internal_notes: "" });
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.filter((b) => {
      if (term && !`${b.student_name} ${b.phone} ${b.whatsapp ?? ""} ${b.email ?? ""}`.toLowerCase().includes(term)) return false;
      if (courseId && b.course_id !== courseId) return false;
      if (status && b.status !== status) return false;
      const day = b.created_at.slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      return true;
    });
  }, [data, q, courseId, status, from, to]);

  function openDetail(b: AdminBooking) {
    setDetail(b);
    setForm({ status: b.status, payment_status: b.payment_status, internal_notes: b.internal_notes ?? "" });
  }

  async function saveDetail() {
    if (!detail) return;
    setBusy(true);
    const { error } = await supabase
      .from("bookings")
      .update({
        status: form.status as Booking["status"],
        payment_status: form.payment_status,
        internal_notes: form.internal_notes.trim() || null,
      })
      .eq("id", detail.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setDetail(null);
    await qc.invalidateQueries({ queryKey: ["admin-bookings"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setDetail(null);
    await qc.invalidateQueries({ queryKey: ["admin-bookings"] });
  }

  function exportCsv() {
    const header = ["id", "created_at", "student_name", "parent_name", "phone", "whatsapp", "email", "age", "governorate", "course", "level", "schedule", "status", "payment_status", "notes", "internal_notes"];
    const rows = list.map((b) => [
      b.id,
      b.created_at,
      b.student_name,
      b.parent_name,
      b.phone,
      b.whatsapp,
      b.email,
      b.age,
      b.governorate,
      b.courses ? pick(b.courses, "title", lang) : "",
      b.level,
      b.schedule,
      b.status,
      b.payment_status,
      b.notes,
      b.internal_notes,
    ]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eduzone-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminSection
      title={t("a_bookings")}
      actions={
        <Button variant="outline" onClick={exportCsv} disabled={list.length === 0}>
          <Download className="h-4 w-4" /> {t("a_export")}
        </Button>
      }
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("a_search_students")} className="ps-9" />
        </div>
        <NativeSelect value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">{t("a_filter_course")}</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {pick(c, "title", lang)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{t("a_filter_status")}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(STATUS_KEY[s])}
            </option>
          ))}
        </NativeSelect>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label={t("a_from")} />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label={t("a_to")} />
      </div>

      {isLoading ? (
        <EmptyState text="…" />
      ) : list.length === 0 ? (
        <EmptyState text={t("a_no_results")} />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[820px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className={thCls}>{t("date")}</th>
                <th className={thCls}>{t("name")}</th>
                <th className={thCls}>{t("phone")}</th>
                <th className={thCls}>{t("course")}</th>
                <th className={thCls}>{t("status")}</th>
                <th className={thCls}>{t("a_payment")}</th>
                <th className={thCls}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className={tdCls}>{new Date(b.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</td>
                  <td className={tdCls}>
                    <span className="font-semibold">{b.student_name}</span>
                    <span className="block text-xs text-muted-foreground">{b.governorate ?? "—"}</span>
                  </td>
                  <td className={tdCls} dir="ltr">
                    {b.phone}
                  </td>
                  <td className={tdCls}>{b.courses ? pick(b.courses, "title", lang) : "—"}</td>
                  <td className={tdCls}>
                    <Badge variant="outline">{t(STATUS_KEY[b.status])}</Badge>
                  </td>
                  <td className={tdCls}>
                    {t(PAYMENTS.find((p) => p.value === b.payment_status)?.key ?? "a_unpaid")}
                  </td>
                  <td className={tdCls}>
                    <Button variant="outline" size="sm" onClick={() => openDetail(b)}>
                      {t("a_detail")}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Dialog open={!!detail} onOpenChange={(open) => (open ? null : setDetail(null))}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detail?.student_name}</DialogTitle>
          </DialogHeader>
          {detail ? (
            <div className="space-y-5">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {[
                  [t("date"), new Date(detail.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB")],
                  [t("course"), detail.courses ? pick(detail.courses, "title", lang) : "—"],
                  [t("f_phone"), detail.phone],
                  [t("f_whatsapp"), detail.whatsapp ?? "—"],
                  [t("email"), detail.email ?? "—"],
                  [t("f_age"), detail.age != null ? String(detail.age) : "—"],
                  [t("f_gov"), detail.governorate ?? "—"],
                  [t("f_parent"), detail.parent_name ?? "—"],
                  [t("f_level"), detail.level ?? "—"],
                  [t("f_schedule"), detail.schedule ?? "—"],
                  [t("f_offer"), detail.offer_id ?? "—"],
                  [t("notes"), detail.notes ?? "—"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-medium break-words">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("a_status_change")}>
                  <NativeSelect value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t(STATUS_KEY[s])}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label={t("a_payment_status")}>
                  <NativeSelect value={form.payment_status} onChange={(e) => setForm((p) => ({ ...p, payment_status: e.target.value }))}>
                    {PAYMENTS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {t(p.key)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label={t("a_internal_notes")} className="sm:col-span-2">
                  <Textarea rows={3} value={form.internal_notes} onChange={(e) => setForm((p) => ({ ...p, internal_notes: e.target.value }))} />
                </Field>
              </div>

              <DialogFooter className="flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={waLink(detail.whatsapp || detail.phone, t("wa_prefill"))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" /> {t("a_contact_wa")}
                  </a>
                </Button>
                <ConfirmDelete onConfirm={() => void remove(detail.id)} />
                <Button variant="outline" onClick={() => setDetail(null)}>
                  {t("close")}
                </Button>
                <Button onClick={() => void saveDetail()} disabled={busy} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
                  {t("save")}
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AdminSection>
  );
}
