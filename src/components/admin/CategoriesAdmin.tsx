import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, type Category } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";
import { AdminSection, ConfirmDelete, EmptyState, ImageField, TableWrap, tdCls, thCls } from "./parts";

const EMPTY = { slug: "", name_ar: "", name_en: "", description_ar: "", description_en: "", image_url: "", parent_id: "", sort_order: "0" };

export function CategoriesAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery(categoriesQuery);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function startEdit(c: Category) {
    setEditing(c);
    setForm({
      slug: c.slug,
      name_ar: c.name_ar,
      name_en: c.name_en,
      description_ar: c.description_ar ?? "",
      description_en: c.description_en ?? "",
      image_url: c.image_url ?? "",
      parent_id: c.parent_id ?? "",
      sort_order: String(c.sort_order),
    });
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.slug.trim() || !form.name_ar.trim() || !form.name_en.trim()) {
      toast.error(t("a_required_fields"));
      return;
    }
    setBusy(true);
    const payload = {
      slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
      name_ar: form.name_ar.trim(),
      name_en: form.name_en.trim(),
      description_ar: form.description_ar.trim() || null,
      description_en: form.description_en.trim() || null,
      image_url: form.image_url || null,
      parent_id: form.parent_id || null,
      sort_order: Number(form.sort_order) || 0,
    };
    const { error } = editing
      ? await supabase.from("categories").update(payload).eq("id", editing.id)
      : await supabase.from("categories").insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setOpen(false);
    await qc.invalidateQueries({ queryKey: ["categories"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    await qc.invalidateQueries({ queryKey: ["categories"] });
  }

  return (
    <AdminSection
      title={t("a_categories")}
      actions={
        <Button onClick={startCreate} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" /> {t("a_new_category")}
        </Button>
      }
    >
      {isLoading ? (
        <EmptyState text="…" />
      ) : data.length === 0 ? (
        <EmptyState text={t("a_no_data")} />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[560px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className={thCls}>{t("name")}</th>
                <th className={thCls}>{t("a_slug")}</th>
                <th className={thCls}>{t("a_parent")}</th>
                <th className={thCls}>{t("a_order")}</th>
                <th className={thCls}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className={tdCls}>
                    <span className="font-semibold">{pick(c, "name", lang)}</span>
                    <span className="block text-xs text-muted-foreground">{pick(c, "description", lang)}</span>
                  </td>
                  <td className={tdCls} dir="ltr">
                    {c.slug}
                  </td>
                  <td className={tdCls}>
                    {c.parent_id ? (data.find((x) => x.id === c.parent_id)?.name_ar ?? "—") : t("a_none")}
                  </td>
                  <td className={tdCls}>{c.sort_order}</td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" aria-label={t("edit")} onClick={() => startEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <ConfirmDelete onConfirm={() => void remove(c.id)} description={t("confirm_delete_d")} />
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
            <DialogTitle>{editing ? t("edit") : t("a_new_category")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label={t("a_name_ar")} required>
              <Input value={form.name_ar} onChange={(e) => setForm((p) => ({ ...p, name_ar: e.target.value }))} />
            </Field>
            <Field label={t("a_name_en")} required>
              <Input dir="ltr" value={form.name_en} onChange={(e) => setForm((p) => ({ ...p, name_en: e.target.value }))} />
            </Field>
            <Field label={t("a_slug")} required>
              <Input dir="ltr" value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} placeholder="languages" />
            </Field>
            <Field label={t("a_parent")}>
              <NativeSelect value={form.parent_id} onChange={(e) => setForm((p) => ({ ...p, parent_id: e.target.value }))}>
                <option value="">{t("a_none")}</option>
                {data
                  .filter((c) => c.id !== editing?.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {pick(c, "name", lang)}
                    </option>
                  ))}
              </NativeSelect>
            </Field>
            <Field label={t("a_short_ar")}>
              <Textarea rows={2} value={form.description_ar} onChange={(e) => setForm((p) => ({ ...p, description_ar: e.target.value }))} />
            </Field>
            <Field label={t("a_short_en")}>
              <Textarea rows={2} dir="ltr" value={form.description_en} onChange={(e) => setForm((p) => ({ ...p, description_en: e.target.value }))} />
            </Field>
            <ImageField label={t("a_image")} value={form.image_url} onChange={(url) => setForm((p) => ({ ...p, image_url: url }))} folder="categories" />
            <Field label={t("a_order")}>
              <Input inputMode="numeric" value={form.sort_order} onChange={(e) => setForm((p) => ({ ...p, sort_order: e.target.value }))} />
            </Field>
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
