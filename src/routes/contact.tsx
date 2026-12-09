import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHero } from "@/components/site/PageHero";
import { Reveal } from "@/components/site/Reveal";
import { Field, NativeSelect } from "@/components/site/fields";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/site/SocialIcons";
import { supabase } from "@/integrations/supabase/client";
import { coursesQuery, settingsQuery } from "@/lib/queries";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { useContact } from "@/lib/use-contact";
import { telLink, waLink } from "@/lib/contact";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "تواصل معنا | EduZone Academy" },
      { name: "description", content: "كلمنا على واتساب 01055686316 أو الخط الأرضي 0472560067، أو ابعتلنا رسالة وهنرد عليك في أقرب وقت." },
      { property: "og:title", content: "Contact EduZone Academy" },
      { property: "og:description", content: "WhatsApp 01055686316, landline 0472560067, or send us a message." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(settingsQuery), context.queryClient.ensureQueryData(coursesQuery)]),
  component: ContactPage,
});

const PHONE = /^\+?[0-9\s-]{8,16}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INQUIRY: { value: string; key: TKey }[] = [
  { value: "info", key: "inq_info" },
  { value: "registration", key: "inq_reg" },
  { value: "pricing", key: "inq_price" },
  { value: "support", key: "inq_tech" },
  { value: "general", key: "inq_general" },
];

function ContactPage() {
  const { t, lang } = useLang();
  const c = useContact();
  const { data: courses = [] } = useQuery(coursesQuery);
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", inquiry_type: "info", course: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((p) => ({ ...p, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.full_name.trim().length < 3) next["full_name"] = t("err_short");
    if (!PHONE.test(form.phone.trim())) next["phone"] = t("err_phone");
    if (form.email.trim() && !EMAIL.test(form.email.trim())) next["email"] = t("err_email");
    if (form.message.trim().length < 10) next["message"] = t("err_short");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const { error } = await supabase.from("contact_messages").insert({
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      inquiry_type: form.inquiry_type,
      course: form.course || null,
      message: form.message.trim(),
    });
    setBusy(false);
    if (error) {
      setErrors({ form: t("err_generic") });
      return;
    }
    setSent(true);
  }

  const cards = [
    { title: t("wa_card_t"), desc: t("wa_card_d"), label: t("wa_card_btn"), href: waLink(c.whatsapp, t("wa_prefill")), Icon: WhatsAppIcon, color: "text-whatsapp" },
    { title: t("phone_card_t"), desc: t("phone_card_d"), label: c.landline, href: telLink(c.landline), Icon: Phone, color: "text-primary" },
    { title: t("fb_card_t"), desc: t("fb_card_d"), label: t("fb_card_btn"), href: c.facebook_url, Icon: FacebookIcon, color: "text-facebook" },
    { title: t("ig_card_t"), desc: t("ig_card_d"), label: t("ig_card_btn"), href: c.instagram_url, Icon: InstagramIcon, color: "text-instagram" },
    { title: t("tt_card_t"), desc: t("tt_card_d"), label: t("tt_card_btn"), href: c.tiktok_url, Icon: TikTokIcon, color: "text-foreground" },
  ];

  return (
    <>
      <PageHero title={t("contact_title")} desc={t("contact_desc")} />

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ title, desc, label, href, Icon, color }, i) => (
            <Reveal key={title} delay={i * 0.05}>
              <article className="flex h-full flex-col rounded-3xl border bg-card p-6 shadow-soft">
                <Icon className={`h-8 w-8 ${color}`} />
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">{desc}</p>
                <Button asChild variant="outline" className="mt-4 rounded-full">
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </Button>
              </article>
            </Reveal>
          ))}
          <Reveal delay={0.25}>
            <article className="flex h-full flex-col rounded-3xl border bg-card p-6 shadow-soft">
              <MapPin className="h-8 w-8 text-primary" />
              <h3 className="mt-4 font-bold">{t("address")}</h3>
              <p className="mt-2 flex-1 text-sm text-muted-foreground">{pick(c.settings, "address", lang)}</p>
            </article>
          </Reveal>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-20">
        <div className="mx-auto max-w-2xl rounded-3xl border bg-card p-7 shadow-soft md:p-9">
          <h2 className="text-2xl font-bold">{t("form_title")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("form_sub")}</p>

          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-16 w-16 text-success" />
              <p className="mt-4 text-xl font-bold">{t("msg_sent")}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t("contact_form_note")}</p>
              <Button
                className="mt-6 rounded-full"
                onClick={() => {
                  setSent(false);
                  setForm({ full_name: "", phone: "", email: "", inquiry_type: "info", course: "", message: "" });
                }}
              >
                {t("form_title")}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
              <Field label={t("f_name")} required error={errors["full_name"]}>
                <Input value={form.full_name} onChange={set("full_name")} maxLength={100} autoComplete="name" />
              </Field>
              <Field label={t("f_phone")} required error={errors["phone"]}>
                <Input dir="ltr" inputMode="tel" value={form.phone} onChange={set("phone")} maxLength={16} autoComplete="tel" />
              </Field>
              <Field label={t("f_email_opt")} error={errors["email"]}>
                <Input dir="ltr" type="email" value={form.email} onChange={set("email")} autoComplete="email" />
              </Field>
              <Field label={t("f_inquiry")} required>
                <NativeSelect value={form.inquiry_type} onChange={set("inquiry_type")}>
                  {INQUIRY.map((o) => (
                    <option key={o.value} value={o.value}>
                      {t(o.key)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("f_course_opt")} className="sm:col-span-2">
                <NativeSelect value={form.course} onChange={set("course")}>
                  <option value="">{t("select")}</option>
                  {courses.map((course) => (
                    <option key={course.id} value={pick(course, "title", lang)}>
                      {pick(course, "title", lang)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t("f_message")} required error={errors["message"]} className="sm:col-span-2">
                <Textarea value={form.message} onChange={set("message")} rows={5} maxLength={2000} />
              </Field>
              {errors["form"] ? <p className="text-sm text-destructive sm:col-span-2">{errors["form"]}</p> : null}
              <Button type="submit" size="lg" disabled={busy} className="sm:col-span-2 bg-gradient-gold text-primary-foreground hover:opacity-90">
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> {t("sending")}
                  </>
                ) : (
                  t("send_message")
                )}
              </Button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
