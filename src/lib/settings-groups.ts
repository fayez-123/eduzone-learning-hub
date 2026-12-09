import type { Json } from "@/integrations/supabase/types";
import type { Settings } from "./queries";
import type { TKey } from "./i18n";

export type SettingFieldType = "text" | "area" | "lines" | "number" | "url" | "image" | "faq";
export type SettingField = { key: keyof Settings; label: TKey; type: SettingFieldType };
export type SettingsGroupId = "about" | "contact" | "homepage" | "settings";
export type SettingsGroup = { id: SettingsGroupId; title: TKey; desc: TKey; fields: SettingField[] };

/** Field groups the admin edits in academy_settings. Column names match src/integrations/supabase/types.ts. */
export const SETTINGS_GROUPS: SettingsGroup[] = [
  {
    id: "about",
    title: "a_about_us",
    desc: "a_about_footer",
    fields: [
      { key: "about_title_ar", label: "a_about_title", type: "text" },
      { key: "about_title_en", label: "a_about_title", type: "text" },
      { key: "about_ar", label: "a_about_text", type: "area" },
      { key: "about_en", label: "a_about_text", type: "area" },
      { key: "mission_ar", label: "a_mission", type: "area" },
      { key: "mission_en", label: "a_mission", type: "area" },
      { key: "vision_ar", label: "a_vision", type: "area" },
      { key: "vision_en", label: "a_vision", type: "area" },
      { key: "values_ar", label: "a_values", type: "lines" },
      { key: "values_en", label: "a_values", type: "lines" },
      { key: "address_ar", label: "a_address", type: "area" },
      { key: "address_en", label: "a_address", type: "area" },
      { key: "map_url", label: "a_map_url", type: "url" },
      { key: "building_image_url", label: "a_building_image", type: "image" },
      { key: "gallery", label: "a_gallery", type: "lines" },
    ],
  },
  {
    id: "contact",
    title: "a_contact_info",
    desc: "a_contact_settings",
    fields: [
      { key: "whatsapp", label: "a_whatsapp", type: "text" },
      { key: "landline", label: "a_landline", type: "text" },
      { key: "email", label: "a_email", type: "text" },
      { key: "facebook_url", label: "a_facebook", type: "url" },
      { key: "instagram_url", label: "a_instagram", type: "url" },
      { key: "tiktok_url", label: "a_tiktok", type: "url" },
    ],
  },
  {
    id: "homepage",
    title: "a_homepage",
    desc: "a_hero",
    fields: [
      { key: "hero_title_ar", label: "a_hero_title", type: "text" },
      { key: "hero_title_en", label: "a_hero_title", type: "text" },
      { key: "hero_desc_ar", label: "a_hero_desc", type: "area" },
      { key: "hero_desc_en", label: "a_hero_desc", type: "area" },
      { key: "hero_image_url", label: "a_hero_image", type: "image" },
      { key: "banner_ar", label: "a_banner", type: "text" },
      { key: "banner_en", label: "a_banner", type: "text" },
      { key: "featured_title_ar", label: "a_featured_title", type: "text" },
      { key: "featured_title_en", label: "a_featured_title", type: "text" },
      { key: "featured_sub_ar", label: "a_featured_sub", type: "text" },
      { key: "featured_sub_en", label: "a_featured_sub", type: "text" },
      { key: "offers_title_ar", label: "a_offers_title", type: "text" },
      { key: "offers_title_en", label: "a_offers_title", type: "text" },
      { key: "why_title_ar", label: "a_why_title", type: "text" },
      { key: "why_title_en", label: "a_why_title", type: "text" },
      { key: "cta1_ar", label: "a_cta1", type: "text" },
      { key: "cta1_en", label: "a_cta1", type: "text" },
      { key: "cta2_ar", label: "a_cta2", type: "text" },
      { key: "cta2_en", label: "a_cta2", type: "text" },
      { key: "stat_students", label: "a_stat_students", type: "number" },
      { key: "stat_courses", label: "a_stat_courses", type: "number" },
      { key: "stat_instructors", label: "a_stat_instructors", type: "number" },
      { key: "stat_programs", label: "a_stat_programs", type: "number" },
    ],
  },
  {
    id: "settings",
    title: "a_website_settings",
    desc: "a_content",
    fields: [
      { key: "footer_ar", label: "a_footer_text", type: "area" },
      { key: "footer_en", label: "a_footer_text", type: "area" },
      { key: "faq", label: "a_faq", type: "faq" },
    ],
  },
];

export function groupById(id: SettingsGroupId): SettingsGroup {
  return SETTINGS_GROUPS.find((g) => g.id === id) ?? SETTINGS_GROUPS[0]!;
}

function faqLine(item: unknown): string {
  if (!item || typeof item !== "object") return "";
  const rec = item as Record<string, unknown>;
  const part = (k: string) => (typeof rec[k] === "string" ? (rec[k] as string) : "");
  return [part("q_ar"), part("a_ar"), part("q_en"), part("a_en")].join(" | ").replace(/(\s*\|\s*)+$/, "");
}

/** Column value -> textarea/input text. */
export function fieldToInput(value: unknown, type: SettingFieldType): string {
  if (value == null) return "";
  if (type === "lines") {
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").join("\n") : "";
  }
  if (type === "faq") {
    if (!Array.isArray(value)) return "";
    return value.map(faqLine).filter(Boolean).join("\n");
  }
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

/** Input text -> column value that matches the schema type. */
export function inputToFieldValue(raw: string, type: SettingFieldType): string | number | string[] | Json | null {
  const trimmed = raw.trim();
  if (type === "lines") {
    return trimmed ? trimmed.split("\n").map((s) => s.trim()).filter(Boolean) : [];
  }
  if (type === "faq") {
    if (!trimmed) return [];
    return trimmed
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [qAr = "", aAr = "", qEn = "", aEn = ""] = line.split("|").map((p) => p.trim());
        return { q_ar: qAr, a_ar: aAr, q_en: qEn, a_en: aEn };
      });
  }
  if (type === "number") {
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return trimmed ? raw : null;
}

export function groupToForm(settings: Settings | null | undefined, group: SettingsGroup): Record<string, string> {
  const form: Record<string, string> = {};
  for (const f of group.fields) {
    const value = settings ? (settings[f.key] as unknown) : null;
    form[f.key] = fieldToInput(value, f.type);
  }
  return form;
}

export function formToPayload(
  form: Record<string, string>,
  group: SettingsGroup,
): Record<string, string | number | string[] | Json | null> {
  const payload: Record<string, string | number | string[] | Json | null> = {};
  for (const f of group.fields) {
    payload[f.key] = inputToFieldValue(form[f.key] ?? "", f.type);
  }
  return payload;
}
