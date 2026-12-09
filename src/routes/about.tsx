import { motion } from "framer-motion";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Eye, MapPin, Navigation, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/PageHero";
import { Reveal, SectionTitle } from "@/components/site/Reveal";
import { settingsQuery } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "من نحن | EduZone Academy" },
      { name: "description", content: "تعرف على EduZone Academy: رسالتنا ورؤيتنا وقيمنا، ومكان الأكاديمية في دسوق، كفر الشيخ." },
      { property: "og:title", content: "About EduZone Academy" },
      { property: "og:description", content: "Our mission, vision, values and where to find the academy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: AboutPage,
});

const DEFAULT_ADDRESS = {
  ar: "دسوق، شارع السينما، بجوار مدرسة المرشدي، كفر الشيخ، مصر",
  en: "Desouk, Cinema Street, next to El-Morshedy School, Kafr El-Sheikh, Egypt",
};

const DEFAULT_VALUES = {
  ar: ["الإتقان في التعليم", "الوضوح والصدق مع الطالب", "الاهتمام بكل طالب على حدة", "التطوير المستمر للمحتوى"],
  en: ["Excellence in teaching", "Honesty and clarity with every learner", "Attention to each student", "Always improving our content"],
};

function AboutPage() {
  const { t, lang } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const address = pick(s, "address", lang) || DEFAULT_ADDRESS[lang];
  const values = (lang === "ar" ? s?.values_ar : s?.values_en) ?? [];
  const list = values.length > 0 ? values : DEFAULT_VALUES[lang];
  const directions = s?.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <>
      <PageHero title={pick(s, "about_title", lang) || t("about_title")} desc={t("contact_desc")} />

      <section className="container mx-auto px-4 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-2xl font-bold">{t("about_identity")}</h2>
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3 h-1 w-16 rounded-full bg-gradient-gold"
            />
            <p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-muted-foreground">{pick(s, "about", lang)}</p>
          </Reveal>
          <Reveal delay={0.1}>
            {s?.building_image_url ? (
              <figure className="overflow-hidden rounded-3xl border shadow-elegant">
                <img src={s.building_image_url} alt={t("building_photo")} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <figcaption className="bg-card px-4 py-3 text-sm text-muted-foreground">{t("building_photo")}</figcaption>
              </figure>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-card/50 text-muted-foreground">
                <Sparkles className="h-8 w-8 text-primary" />
                <p className="text-sm">{t("building_photo")}</p>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-16">
        <div className="grid gap-6 md:grid-cols-2">
          <Reveal>
            <article className="h-full rounded-3xl border bg-card p-7 shadow-soft">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-gold text-primary-foreground">
                <Target className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-xl font-bold">{t("about_mission")}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{pick(s, "mission", lang) || t("about_mission_d")}</p>
            </article>
          </Reveal>
          <Reveal delay={0.08}>
            <article className="h-full rounded-3xl border bg-card p-7 shadow-soft">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-gold text-primary-foreground">
                <Eye className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-xl font-bold">{t("about_vision")}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{pick(s, "vision", lang) || t("about_vision_d")}</p>
            </article>
          </Reveal>
        </div>
      </section>

      <section className="bg-ink py-16 text-ink-foreground">
        <div className="container mx-auto px-4">
          <SectionTitle title={t("about_values")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {list.map((v, i) => (
              <Reveal key={v} delay={i * 0.06}>
                <div className="h-full rounded-3xl border border-primary/15 bg-card/5 p-6 backdrop-blur">
                  <span className="text-2xl font-extrabold text-primary">{String(i + 1).padStart(2, "0")}</span>
                  <p className="mt-3 font-semibold">{v}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-8 rounded-3xl border bg-card p-8 shadow-soft md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <MapPin className="h-6 w-6 text-primary" />
              {t("about_location")}
            </h2>
            <p className="mt-3 text-lg text-muted-foreground">{address}</p>
          </div>
          <Button asChild size="lg" className="rounded-full bg-gradient-gold text-primary-foreground hover:opacity-90">
            <a href={directions} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> {t("get_directions")}
            </a>
          </Button>
        </div>
      </section>
    </>
  );
}
