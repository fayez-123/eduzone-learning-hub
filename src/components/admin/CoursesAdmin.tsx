import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { adminCoursesQuery, categoriesQuery, type Course } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";
import { AdminSection, ConfirmDelete, EmptyState, ImageField, TableWrap, tdCls, thCls } from "./parts";

type CourseForm = {
  slug: string;
  title_ar: string;
  title_en: string;
  short_ar: string;
  short_en: string;
  intro_ar: string;
  intro_en: string;
  description_ar: string;
  description_en: string;
  content_ar: string;
  content_en: string;
  learn_ar: string;
  learn_en: string;
  objectives_ar: string;
  objectives_en: string;
  skills_ar: string;
  skills_en: string;
  audience_ar: string;
  audience_en: string;
  requirements_ar: string;
  requirements_en: string;
  duration_ar: string;
  duration_en: string;
  instructor_ar: string;
  instructor_en: string;
  category_id: string;
  price: string;
  promo_price: string;
  sessions: string;
  age_group: string;
  levels: string;
  audiences: string;
  icon: string;
  image_url: string;
  sort_order: string;
  packages: string;
  faq: string;
  is_online: boolean;
  is_active: boolean;
  is_featured: boolean;
};

const EMPTY: CourseForm = {
  slug: "",
  title_ar: "",
  title_en: "",
  short_ar: "",
  short_en: "",
  intro_ar: "",
  intro_en: "",
  description_ar: "",
  description_en: "",
  content_ar: "",
  content_en: "",
  learn_ar: "",
  learn_en: "",
  objectives_ar: "",
  objectives_en: "",
  skills_ar: "",
  skills_en: "",
  audience_ar: "",
  audience_en: "",
  requirements_ar: "",
  requirements_en: "",
  duration_ar: "",
  duration_en: "",
  instructor_ar: "",
  instructor_en: "",
  category_id: "",
  price: "",
  promo_price: "",
  sessions: "",
  age_group: "",
  levels: "beginner\nintermediate\nadvanced",
  audiences: "children\nadults",
  icon: "📘",
  image_url: "",
  sort_order: "0",
  packages: "",
  faq: "",
  is_online: true,
  is_active: true,
  is_featured: false,
};

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function packagesToText(value: Json): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((p) => {
      if (!p || typeof p !== "object") return "";
      const rec = p as Record<string, unknown>;
      const name = typeof rec["name"] === "string" ? rec["name"] : "";
      const price = typeof rec["price"] === "string" ? rec["price"] : "";
      return [name, price].filter(Boolean).join(" | ");
    })
    .filter(Boolean)
    .join("\n");
}

function faqToText(value: Json): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((p) => {
      if (!p || typeof p !== "object") return "";
      const rec = p as Record<string, unknown>;
      const part = (k: string) => (typeof rec[k] === "string" ? (rec[k] as string) : "");
      return [part("q_ar"), part("a_ar"), part("q_en"), part("a_en")].join(" | ");
    })
    .filter(Boolean)
    .join("\n");
}

function fromCourse(c: Course): CourseForm {
  return {
    slug: c.slug,
    title_ar: c.title_ar,
    title_en: c.title_en,
    short_ar: c.short_ar ?? "",
    short_en: c.short_en ?? "",
    intro_ar: c.intro_ar ?? "",
    intro_en: c.intro_en ?? "",
    description_ar: c.description_ar ?? "",
    description_en: c.description_en ?? "",
    content_ar: c.content_ar ?? "",
    content_en: c.content_en ?? "",
    learn_ar: c.learn_ar.join("\n"),
    learn_en: c.learn_en.join("\n"),
    objectives_ar: c.objectives_ar.join("\n"),
    objectives_en: c.objectives_en.join("\n"),
    skills_ar: c.skills_ar.join("\n"),
    skills_en: c.skills_en.join("\n"),
    audience_ar: c.audience_ar ?? "",
    audience_en: c.audience_en ?? "",
    requirements_ar: c.requirements_ar ?? "",
    requirements_en: c.requirements_en ?? "",
    duration_ar: c.duration_ar ?? "",
    duration_en: c.duration_en ?? "",
    instructor_ar: c.instructor_ar ?? "",
    instructor_en: c.instructor_en ?? "",
    category_id: c.category_id ?? "",
    price: c.price != null ? String(c.price) : "",
    promo_price: c.promo_price != null ? String(c.promo_price) : "",
    sessions: c.sessions != null ? String(c.sessions) : "",
    age_group: c.age_group ?? "",
    levels: c.levels.join("\n"),
    audiences: c.audiences.join("\n"),
    icon: c.icon ?? "",
    image_url: c.image_url ?? "",
    sort_order: String(c.sort_order),
    packages: packagesToText(c.packages),
    faq: faqToText(c.faq),
    is_online: c.is_online,
    is_active: c.is_active,
    is_featured: c.is_featured,
  };
}

function textOrNull(v: string): string | null {
  return v.trim() ? v.trim() : null;
}

function numOrNull(v: string): number | null {
  return v.trim() ? Number(v) : null;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export function CoursesAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery(adminCoursesQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseForm>(EMPTY);
  const [busy, setBusy] = useState(false);

  const counts = useMemo(
    () => ({
      all: data.length,
      active: data.filter((c) => c.is_active).length,
      inactive: data.filter((c) => !c.is_active).length,
    }),
    [data],
  );

  const list = useMemo(() => {
    const byStatus =
      status === "all" ? data : data.filter((c) => (status === "active" ? c.is_active : !c.is_active));
    const q = search.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter((c) => `${c.title_ar} ${c.title_en} ${c.slug}`.toLowerCase().includes(q));
  }, [data, search, status]);

  const set = <K extends keyof CourseForm>(key: K) => (value: CourseForm[K]) => setForm((p) => ({ ...p, [key]: value }));

  function startCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }

  function startEdit(c: Course) {
    setEditing(c);
    setForm(fromCourse(c));
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title_ar.trim() || !form.title_en.trim() || !form.slug.trim()) {
      toast.error(t("a_required_fields"));
      return;
    }
    const packages = lines(form.packages).map((line) => {
      const [name = "", price = ""] = line.split("|").map((p) => p.trim());
      return { name, price };
    });
    const faq = lines(form.faq).map((line) => {
      const [q_ar = "", a_ar = "", q_en = "", a_en = ""] = line.split("|").map((p) => p.trim());
      return { q_ar, a_ar, q_en, a_en };
    });
    const payload = {
      slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
      title_ar: form.title_ar.trim(),
      title_en: form.title_en.trim(),
      short_ar: textOrNull(form.short_ar),
      short_en: textOrNull(form.short_en),
      intro_ar: textOrNull(form.intro_ar),
      intro_en: textOrNull(form.intro_en),
      description_ar: textOrNull(form.description_ar),
      description_en: textOrNull(form.description_en),
      content_ar: textOrNull(form.content_ar),
      content_en: textOrNull(form.content_en),
      learn_ar: lines(form.learn_ar),
      learn_en: lines(form.learn_en),
      objectives_ar: lines(form.objectives_ar),
      objectives_en: lines(form.objectives_en),
      skills_ar: lines(form.skills_ar),
      skills_en: lines(form.skills_en),
      audience_ar: textOrNull(form.audience_ar),
      audience_en: textOrNull(form.audience_en),
      requirements_ar: textOrNull(form.requirements_ar),
      requirements_en: textOrNull(form.requirements_en),
      duration_ar: textOrNull(form.duration_ar),
      duration_en: textOrNull(form.duration_en),
      instructor_ar: textOrNull(form.instructor_ar),
      instructor_en: textOrNull(form.instructor_en),
      category_id: form.category_id || null,
      price: numOrNull(form.price),
      promo_price: numOrNull(form.promo_price),
      sessions: numOrNull(form.sessions),
      age_group: textOrNull(form.age_group),
      levels: lines(form.levels),
      audiences: lines(form.audiences),
      icon: textOrNull(form.icon),
      image_url: textOrNull(form.image_url),
      sort_order: Number(form.sort_order) || 0,
      packages: packages as unknown as NonNullable<Json>,
      faq: faq as unknown as NonNullable<Json>,
      is_online: form.is_online,
      is_active: form.is_active,
      is_featured: form.is_featured,
    };
    setBusy(true);
    const { error } = editing
      ? await supabase.from("courses").update(payload).eq("id", editing.id)
      : await supabase.from("courses").insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setOpen(false);
    await qc.invalidateQueries({ queryKey: ["courses"] });
    await qc.invalidateQueries({ queryKey: ["course", payload.slug] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    await qc.invalidateQueries({ queryKey: ["courses"] });
  }

  async function toggle(c: Course, field: "is_active" | "is_featured") {
    const patch = field === "is_active" ? { is_active: !c.is_active } : { is_featured: !c.is_featured };
    const { error } = await supabase.from("courses").update(patch).eq("id", c.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["courses"] });
  }

  return (
    <AdminSection
      title={t("a_courses")}
      actions={
        <Button onClick={startCreate} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" /> {t("a_new_course")}
        </Button>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("a_search")} className="ps-9" />
        </div>
        {([
          ["all", t("all"), counts.all],
          ["active", t("a_active"), counts.active],
          ["inactive", t("a_inactive"), counts.inactive],
        ] as const).map(([key, label, n]) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={status === key ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setStatus(key)}
          >
            {label} <span className="ms-1 opacity-70">({n})</span>
          </Button>
        ))}
      </div>

      {isLoading ? (
        <EmptyState text="…" />
      ) : list.length === 0 ? (
        <EmptyState text={t("a_no_results")} />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[720px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className={thCls}>{t("course")}</th>
                <th className={thCls}>{t("a_category")}</th>
                <th className={thCls}>{t("a_price")}</th>
                <th className={thCls}>{t("a_active")}</th>
                <th className={thCls}>{t("a_featured")}</th>
                <th className={thCls}>{t("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className={tdCls}>
                    <span className="font-semibold">
                      {c.icon} {pick(c, "title", lang)}
                    </span>
                    <span className="block text-xs text-muted-foreground" dir="ltr">
                      {c.slug}
                    </span>
                  </td>
                  <td className={tdCls}>{c.categories ? pick(c.categories, "name", lang) : "—"}</td>
                  <td className={tdCls}>{c.price != null ? `${c.price} ${t("egp")}` : t("price_contact")}</td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-2">
                      <Switch checked={c.is_active} onCheckedChange={() => void toggle(c, "is_active")} />
                      <Badge variant="outline" className={c.is_active ? "border-primary/40 text-primary" : "text-muted-foreground"}>
                        {c.is_active ? t("a_active") : t("a_inactive")}
                      </Badge>
                    </div>
                  </td>
                  <td className={tdCls}>
                    <Switch checked={c.is_featured} onCheckedChange={() => void toggle(c, "is_featured")} />
                  </td>
                  <td className={tdCls}>
                    <Button variant="ghost" size="icon" aria-label={t("edit")} onClick={() => startEdit(c)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? `${t("edit")}: ${pick(editing, "title", lang)}` : t("a_new_course")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-6" noValidate>
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-bold text-primary">{t("a_basic_info")}</legend>
              <Field label={t("a_title_ar")} required>
                <Input value={form.title_ar} onChange={(e) => set("title_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_title_en")} required>
                <Input dir="ltr" value={form.title_en} onChange={(e) => set("title_en")(e.target.value)} />
              </Field>
              <Field label={t("a_slug")} required>
                <Input dir="ltr" value={form.slug} onChange={(e) => set("slug")(e.target.value)} />
              </Field>
              <Field label={t("a_category")}>
                <NativeSelect value={form.category_id} onChange={(e) => set("category_id")(e.target.value)}>
                  <option value="">{t("a_none")}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pick(c, "name", lang)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("a_icon")}>
                <Input value={form.icon} onChange={(e) => set("icon")(e.target.value)} maxLength={4} />
              </Field>
              <Field label={t("a_age_group")}>
                <Input value={form.age_group} onChange={(e) => set("age_group")(e.target.value)} placeholder="6+" />
              </Field>
              <Field label={t("a_price")}>
                <Input dir="ltr" inputMode="decimal" value={form.price} onChange={(e) => set("price")(e.target.value)} />
              </Field>
              <Field label={t("a_promo")}>
                <Input dir="ltr" inputMode="decimal" value={form.promo_price} onChange={(e) => set("promo_price")(e.target.value)} />
              </Field>
              <Field label={t("sessions")}>
                <Input dir="ltr" inputMode="numeric" value={form.sessions} onChange={(e) => set("sessions")(e.target.value)} />
              </Field>
              <Field label={t("a_order")}>
                <Input dir="ltr" inputMode="numeric" value={form.sort_order} onChange={(e) => set("sort_order")(e.target.value)} />
              </Field>
              <ImageField label={t("a_image")} value={form.image_url} onChange={set("image_url")} folder="courses" />
              <div className="grid gap-2 sm:col-span-2 sm:grid-cols-3">
                <Toggle label={t("a_active")} checked={form.is_active} onChange={set("is_active")} />
                <Toggle label={t("a_featured")} checked={form.is_featured} onChange={set("is_featured")} />
                <Toggle label={t("online_available")} checked={form.is_online} onChange={set("is_online")} />
              </div>
              <Field label={t("a_short_ar")} className="sm:col-span-1">
                <Textarea rows={2} value={form.short_ar} onChange={(e) => set("short_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_short_en")}>
                <Textarea rows={2} dir="ltr" value={form.short_en} onChange={(e) => set("short_en")(e.target.value)} />
              </Field>
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-bold text-primary">{t("a_details_ar_en")}</legend>
              <Field label={t("a_intro_ar")}>
                <Textarea rows={2} value={form.intro_ar} onChange={(e) => set("intro_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_intro_en")}>
                <Textarea rows={2} dir="ltr" value={form.intro_en} onChange={(e) => set("intro_en")(e.target.value)} />
              </Field>
              <Field label={t("a_desc_ar")}>
                <Textarea rows={4} value={form.description_ar} onChange={(e) => set("description_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_desc_en")}>
                <Textarea rows={4} dir="ltr" value={form.description_en} onChange={(e) => set("description_en")(e.target.value)} />
              </Field>
              <Field label={t("a_content_ar")}>
                <Textarea rows={4} value={form.content_ar} onChange={(e) => set("content_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_content_en")}>
                <Textarea rows={4} dir="ltr" value={form.content_en} onChange={(e) => set("content_en")(e.target.value)} />
              </Field>
              <Field label={t("a_learn_ar")}>
                <Textarea rows={4} value={form.learn_ar} onChange={(e) => set("learn_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_learn_en")}>
                <Textarea rows={4} dir="ltr" value={form.learn_en} onChange={(e) => set("learn_en")(e.target.value)} />
              </Field>
              <Field label={t("a_objectives_ar")}>
                <Textarea rows={3} value={form.objectives_ar} onChange={(e) => set("objectives_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_objectives_en")}>
                <Textarea rows={3} dir="ltr" value={form.objectives_en} onChange={(e) => set("objectives_en")(e.target.value)} />
              </Field>
              <Field label={t("a_skills_ar")}>
                <Textarea rows={3} value={form.skills_ar} onChange={(e) => set("skills_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_skills_en")}>
                <Textarea rows={3} dir="ltr" value={form.skills_en} onChange={(e) => set("skills_en")(e.target.value)} />
              </Field>
              <Field label={t("a_audience_ar")}>
                <Textarea rows={2} value={form.audience_ar} onChange={(e) => set("audience_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_audience_en")}>
                <Textarea rows={2} dir="ltr" value={form.audience_en} onChange={(e) => set("audience_en")(e.target.value)} />
              </Field>
              <Field label={t("a_requirements_ar")}>
                <Textarea rows={2} value={form.requirements_ar} onChange={(e) => set("requirements_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_requirements_en")}>
                <Textarea rows={2} dir="ltr" value={form.requirements_en} onChange={(e) => set("requirements_en")(e.target.value)} />
              </Field>
              <Field label={t("a_duration_ar")}>
                <Input value={form.duration_ar} onChange={(e) => set("duration_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_duration_en")}>
                <Input dir="ltr" value={form.duration_en} onChange={(e) => set("duration_en")(e.target.value)} />
              </Field>
              <Field label={t("a_instructor_ar")}>
                <Input value={form.instructor_ar} onChange={(e) => set("instructor_ar")(e.target.value)} />
              </Field>
              <Field label={t("a_instructor_en")}>
                <Input dir="ltr" value={form.instructor_en} onChange={(e) => set("instructor_en")(e.target.value)} />
              </Field>
              <Field label={t("a_levels_lines")}>
                <Textarea rows={3} dir="ltr" value={form.levels} onChange={(e) => set("levels")(e.target.value)} />
              </Field>
              <Field label={t("a_audiences_lines")}>
                <Textarea rows={2} dir="ltr" value={form.audiences} onChange={(e) => set("audiences")(e.target.value)} />
              </Field>
              <Field label={t("a_packages")}>
                <Textarea rows={3} value={form.packages} onChange={(e) => set("packages")(e.target.value)} placeholder="4 حصص | 600" />
              </Field>
              <Field label={t("a_faq")}>
                <Textarea rows={3} value={form.faq} onChange={(e) => set("faq")(e.target.value)} />
              </Field>
            </fieldset>

            <DialogFooter className="sm:justify-between">
              {editing ? (
                <ConfirmDelete
                  label={t("a_delete_course")}
                  description={t("a_delete_course_d")}
                  onConfirm={() => {
                    void remove(editing.id);
                    setOpen(false);
                  }}
                />
              ) : (
                <span />
              )}
              <span className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={busy} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
                  {t("save")}
                </Button>
              </span>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminSection>
  );
}
