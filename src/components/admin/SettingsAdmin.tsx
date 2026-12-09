import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { settingsQuery } from "@/lib/queries";
import { useLang } from "@/lib/i18n";
import { formToPayload, groupById, groupToForm, type SettingField, type SettingsGroupId } from "@/lib/settings-groups";
import { AdminSection, EmptyState, ImageField } from "./parts";

function labelFor(field: SettingField, t: (k: SettingField["label"]) => string): string {
  const suffix = field.key.endsWith("_ar") ? " (AR)" : field.key.endsWith("_en") ? " (EN)" : "";
  return `${t(field.label)}${suffix}`;
}

export function SettingsAdmin({ groupId }: { groupId: SettingsGroupId }) {
  const { t } = useLang();
  const qc = useQueryClient();
  const group = groupById(groupId);
  const { data: settings, isLoading } = useQuery(settingsQuery);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setForm(groupToForm(settings, group));
  }, [settings, group]);

  const set = (key: string) => (value: string) => setForm((p) => ({ ...p, [key]: value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = formToPayload(form, group);
    const { error } = await supabase
      .from("academy_settings")
      .update(payload as unknown as Database["public"]["Tables"]["academy_settings"]["Update"])
      .eq("id", 1);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    await qc.invalidateQueries({ queryKey: ["settings"] });
  }

  if (isLoading) {
    return (
      <AdminSection title={t(group.title)}>
        <EmptyState text="…" />
      </AdminSection>
    );
  }

  return (
    <AdminSection title={t(group.title)} desc={t(group.desc)}>
      <form onSubmit={save} className="grid gap-4 rounded-3xl border bg-card p-6 shadow-soft sm:grid-cols-2" noValidate>
        {group.fields.map((field) => {
          const value = form[field.key] ?? "";
          const wide = field.type === "area" || field.type === "lines" || field.type === "faq";
          if (field.type === "image") {
            return (
              <div key={field.key} className="sm:col-span-2">
                <ImageField label={labelFor(field, t)} value={value} onChange={set(field.key)} folder="academy" />
              </div>
            );
          }
          return (
            <Field key={field.key} label={labelFor(field, t)} className={wide ? "sm:col-span-2" : ""}>
              {wide ? (
                <Textarea
                  rows={field.type === "area" ? 3 : 5}
                  value={value}
                  onChange={(e) => set(field.key)(e.target.value)}
                  dir={field.key.endsWith("_en") ? "ltr" : undefined}
                />
              ) : (
                <Input
                  value={value}
                  onChange={(e) => set(field.key)(e.target.value)}
                  dir={field.key.endsWith("_en") || field.type === "url" || field.type === "number" ? "ltr" : undefined}
                  inputMode={field.type === "number" ? "numeric" : undefined}
                />
              )}
            </Field>
          );
        })}
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t("a_save_changes")}
          </Button>
        </div>
      </form>
    </AdminSection>
  );
}
