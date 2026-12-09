import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import { adminCoursesQuery, isOfferLive, type Offer } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";
import { AdminSection, ConfirmDelete, EmptyState, ImageField, TableWrap, tdCls, thCls } from "./parts";

type OfferForm = {
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  course_id: string;
  package_ar: string;
  package_en: string;
  promo_code: string;
  original_price: string;
  discounted_price: string;
  discount_percent: string;
  start_date: string;
  end_date: string;
  sort_order: string;
  image_url: string;
  is_active: boolean;
  show_countdown: boolean;
};

const EMPTY: OfferForm = {
  title_ar: "",
  title_en: "",
  description_ar: "",
  description_en: "",
  course_id: "",
  package_ar: "",
  package_en: "",
  promo_code: "",
  original_price: "",
  discounted_price: "",
  discount_percent: "",
  start_date: "",
  end_date: "",
  sort_order: "0",
  image_url: "",
  is_active: true,
  show_countdown: true,
};

function fromOffer(o: Offer): OfferForm {
  return {
    title_ar: o.title_ar,
    title_en: o.title_en,
    description_ar: o.description_ar ?? "",
    description_en: o.description_en ?? "",
    course_id: o.course_id ?? "",
    package_ar: o.package_ar ?? "",
    package_en: o.package_en ?? "",
    promo_code: o.promo_code ?? "",
    original_price: o.original_price != null ? String(o.original_price) : "",
    discounted_price: o.discounted_price != null ? String(o.discounted_price) : "",
    discount_percent: o.discount_percent != null ? String(o.discount_percent) : "",
    start_date: o.start_date ?? "",
    end_date: o.end_date ?? "",
    sort_order: String(o.sort_order),
    image_url: o.image_url ?? "",
    is_active: o.is_active,
    show_countdown: o.show_countdown,
  };
}

function numOrNull(v: string): number | null {
  return v.trim() ? Number(v) : null;
}

export function OffersAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-offers"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("offers").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return rows as Offer[];
    },
  });
  const { data: courses = [] } = useQuery(adminCoursesQuery);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [form, setForm] = useState<OfferForm>(EMPTY);
  const [busy, setBusy] = useState(false);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function startEdit(o: Offer) {
    setEditing(o);
    setForm(fromOffer(o));
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title_ar.trim() || !form.title_en.trim()) {
      toast.error(t("a_required_fields"));
      return;
    }
    const payload = {
      title_ar: form.title_ar.trim(),
      title_en: form.title_en.trim(),
      description_ar: form.description_ar.trim() || null,
      description_en: form.description_en.trim() || null,
      course_id: form.course_id || null,
      package_ar: form.package_ar.trim() || null,
      package_en: form.package_en.trim() || null,
      promo_code: form.promo_code.trim() || null,
      original_price: numOrNull(form.original_price),
      discounted_price: numOrNull(form.discounted_price),
      discount_percent: numOrNull(form.discount_percent),
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      sort_order: Number(form.sort_order) || 0,
      image_url: form.image_url || null,
      is_active: form.is_active,
      show_countdown: form.show_countdown,
    };
    setBusy(true);
    const { error } = editing
      ? await supabase.from("offers").update(payload).eq("id", editing.id)
      : await supabase.from("offers").insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setOpen(false);
    await qc.invalidateQueries({ queryKey: ["admin-offers"] });
    await qc.invalidateQueries({ queryKey: ["offers"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("offers").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    await qc.invalidateQueries({ queryKey: ["admin-offers"] });
    await qc.invalidateQueries({ queryKey: ["offers"] });
  }

  return (
    <AdminSection
      title={t("a_offers")}
      actions={
        <Button onClick={startCreate} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" /> {t("a_new_offer")}
        </Button>
      }
    >
      {isLoading ? (
        <EmptyState text="…" />
      ) : data.length === 0 ? (
        <EmptyState text={t("a_no_data")} />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[720px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className={thCls}>{t("a_title_ar")}</th>
                <th className={thCls}>{t("a_related_course")}</th>
                <th className={thCls}>{t("a_discounted")}</th>
                <th className={thCls}>{t("a_end")}</th>
                <th className={thCls}>{t("status")}</th>
                <th className={thCls}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((o) => (
                <tr key={o.id} className="border-b last:border-0">
                  <td className={tdCls}>
                    <span className="font-semibold">{pick(o, "title", lang)}</span>
                    {o.promo_code ? (
                      <span className="block text-xs text-muted-foreground" dir="ltr">
                        {o.promo_code}
                      </span>
                    ) : null}
                  </td>
                  <td className={tdCls}>{o.course_id ? (courses.find((c) => c.id === o.course_id)?.title_ar ?? "—") : "—"}</td>
                  <td className={tdCls}>{o.discounted_price != null ? `${o.discounted_price} ${t("egp")}` : "—"}</td>
                  <td className={tdCls}>{o.end_date ?? "—"}</td>
                  <td className={tdCls}>
                    {isOfferLive(o) ? (
                      <Badge className="bg-primary/15 text-primary" variant="outline">
                        {t("a_live")}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        {o.is_active ? t("a_expired") : t("a_inactive")}
                      </Badge>
                    )}
                  </td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" aria-label={t("edit")} onClick={() => startEdit(o)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ConfirmDelete onConfirm={() => void remove(o.id)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("edit") : t("a_new_offer")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label={t("a_title_ar")} required>
              <Input value={form.title_ar} onChange={(e) => setForm((p) => ({ ...p, title_ar: e.target.value }))} />
            </Field>
            <Field label={t("a_title_en")} required>
              <Input dir="ltr" value={form.title_en} onChange={(e) => setForm((p) => ({ ...p, title_en: e.target.value }))} />
            </Field>
            <Field label={t("a_desc_ar")}>
              <Textarea rows={2} value={form.description_ar} onChange={(e) => setForm((p) => ({ ...p, description_ar: e.target.value }))} />
            </Field>
            <Field label={t("a_desc_en")}>
              <Textarea rows={2} dir="ltr" value={form.description_en} onChange={(e) => setForm((p) => ({ ...p, description_en: e.target.value }))} />
            </Field>
            <Field label={t("a_related_course")}>
              <NativeSelect value={form.course_id} onChange={(e) => setForm((p) => ({ ...p, course_id: e.target.value }))}>
                <option value="">{t("a_none")}</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c, "title", lang)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t("a_promo_code")}>
              <Input dir="ltr" value={form.promo_code} onChange={(e) => setForm((p) => ({ ...p, promo_code: e.target.value }))} />
            </Field>
            <Field label={t("a_package_ar")}>
              <Input value={form.package_ar} onChange={(e) => setForm((p) => ({ ...p, package_ar: e.target.value }))} />
            </Field>
            <Field label={t("a_package_en")}>
              <Input dir="ltr" value={form.package_en} onChange={(e) => setForm((p) => ({ ...p, package_en: e.target.value }))} />
            </Field>
            <Field label={t("a_original")}>
              <Input dir="ltr" inputMode="decimal" value={form.original_price} onChange={(e) => setForm((p) => ({ ...p, original_price: e.target.value }))} />
            </Field>
            <Field label={t("a_discounted")}>
              <Input dir="ltr" inputMode="decimal" value={form.discounted_price} onChange={(e) => setForm((p) => ({ ...p, discounted_price: e.target.value }))} />
            </Field>
            <Field label={t("a_percent")}>
              <Input dir="ltr" inputMode="numeric" value={form.discount_percent} onChange={(e) => setForm((p) => ({ ...p, discount_percent: e.target.value }))} />
            </Field>
            <Field label={t("a_order")}>
              <Input dir="ltr" inputMode="numeric" value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </Field>
            <Field label={t("a_start")}>
              <Input type="date" dir="ltr" value={form.start_date} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))} />
            </Field>
            <Field label={t("a_end")}>
              <Input type="date" dir="ltr" value={form.end_date} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))} />
            </Field>
            <ImageField label={t("a_image")} value={form.image_url} onChange={(url) => setForm((p) => ({ ...p, image_url: url }))} folder="offers" />
            <div className="grid gap-2">
              <label className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium">
                {t("a_active")}
                <Switch checked={form.is_active} onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: v }))} />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium">
                {t("ends")}
                <Switch checked={form.show_countdown} onCheckedChange={(v) => setForm((p) => ({ ...p, show_countdown: v }))} />
              </label>
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={busy} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
                {t("save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminSection>
  );
}
