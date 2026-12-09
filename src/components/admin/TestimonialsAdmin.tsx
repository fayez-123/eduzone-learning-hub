import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import { adminCoursesQuery, type Testimonial } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";
import { AdminSection, ConfirmDelete, EmptyState, ImageField, TableWrap, tdCls, thCls } from "./parts";

type TestimonialForm = {
  author_name: string;
  author_role: string;
  content: string;
  content_en: string;
  rating: string;
  avatar_url: string;
  course_id: string;
  sort_order: string;
  is_approved: boolean;
};

const EMPTY: TestimonialForm = { author_name: "", author_role: "", content: "", content_en: "", rating: "5", avatar_url: "", course_id: "", sort_order: "0", is_approved: true };

export function TestimonialsAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-testimonials"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("testimonials").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return rows as Testimonial[];
    },
  });
  const { data: courses = [] } = useQuery(adminCoursesQuery);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState<TestimonialForm>(EMPTY);
  const [busy, setBusy] = useState(false);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function startEdit(r: Testimonial) {
    setEditing(r);
    setForm({
      author_name: r.author_name,
      author_role: r.author_role ?? "",
      content: r.content,
      content_en: r.content_en ?? "",
      rating: String(r.rating),
      avatar_url: r.avatar_url ?? "",
      course_id: r.course_id ?? "",
      sort_order: String(r.sort_order),
      is_approved: r.is_approved,
    });
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.author_name.trim() || !form.content.trim()) {
      toast.error(t("a_required_fields"));
      return;
    }
    const rating = Math.min(5, Math.max(1, Number(form.rating) || 5));
    const payload = {
      author_name: form.author_name.trim(),
      author_role: form.author_role.trim() || null,
      content: form.content.trim(),
      content_en: form.content_en.trim() || null,
      rating,
      avatar_url: form.avatar_url || null,
      course_id: form.course_id || null,
      sort_order: Number(form.sort_order) || 0,
      is_approved: form.is_approved,
    };
    setBusy(true);
    const { error } = editing
      ? await supabase.from("testimonials").update(payload).eq("id", editing.id)
      : await supabase.from("testimonials").insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setOpen(false);
    await qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    await qc.invalidateQueries({ queryKey: ["testimonials"] });
  }

  async function toggleApproved(r: Testimonial) {
    const { error } = await supabase.from("testimonials").update({ is_approved: !r.is_approved }).eq("id", r.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    await qc.invalidateQueries({ queryKey: ["testimonials"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("testimonials").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    await qc.invalidateQueries({ queryKey: ["admin-testimonials"] });
    await qc.invalidateQueries({ queryKey: ["testimonials"] });
  }

  return (
    <AdminSection
      title={t("a_testimonials")}
      actions={
        <Button onClick={startCreate} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" /> {t("a_new_testimonial")}
        </Button>
      }
    >
      {isLoading ? (
        <EmptyState text="…" />
      ) : data.length === 0 ? (
        <EmptyState text={t("a_no_data")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((r) => (
            <article key={r.id} className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.author_name}</p>
                  <p className="text-xs text-muted-foreground">{r.author_role ?? "—"}</p>
                </div>
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? "fill-primary text-primary" : "text-muted"}`} />
                  ))}
                </div>
              </div>
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{pick(r, "content", lang) || r.content}</p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <Switch checked={r.is_approved} onCheckedChange={() => void toggleApproved(r)} />
                  {r.is_approved ? t("a_approved") : t("a_unapprove")}
                </label>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" aria-label={t("edit")} onClick={() => startEdit(r)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <ConfirmDelete onConfirm={() => void remove(r.id)} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("edit") : t("a_new_testimonial")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label={t("a_author")} required>
              <Input value={form.author_name} onChange={(e) => setForm((p) => ({ ...p, author_name: e.target.value }))} />
            </Field>
            <Field label={t("a_role")}>
              <Input value={form.author_role} onChange={(e) => setForm((p) => ({ ...p, author_role: e.target.value }))} />
            </Field>
            <Field label={t("a_content_text")} required className="sm:col-span-2">
              <Textarea rows={3} value={form.content} onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))} />
            </Field>
            <Field label={t("a_review_en")} className="sm:col-span-2">
              <Textarea rows={3} dir="ltr" value={form.content_en} onChange={(e) => setForm((p) => ({ ...p, content_en: e.target.value }))} />
            </Field>
            <Field label={t("a_rating")}>
              <NativeSelect value={form.rating} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} / 5
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t("a_order")}>
              <Input dir="ltr" inputMode="numeric" value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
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
            <label className="flex items-center justify-between gap-3 self-end rounded-xl border px-3 py-2.5 text-sm font-medium">
              {t("a_approved")}
              <Switch checked={form.is_approved} onCheckedChange={(v) => setForm((p) => ({ ...p, is_approved: v }))} />
            </label>
            <div className="sm:col-span-2">
              <ImageField label={t("a_image")} value={form.avatar_url} onChange={(url) => setForm((p) => ({ ...p, avatar_url: url }))} folder="testimonials" />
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
