import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, Award, BookOpen, Calculator, Clock, Code2, Globe2, Headphones, Languages, Map, Palette, Sparkles, Star, Users, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { categoriesQuery, coursesQuery, offersQuery, settingsQuery, testimonialsQuery } from "@/lib/queries";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { Reveal, SectionTitle, WordsReveal } from "@/components/site/Reveal";
import { Counter } from "@/components/site/Counter";
import { CourseCard, CourseCardSkeleton } from "@/components/site/CourseCard";
import { OfferCard } from "@/components/site/OfferCard";
import { useBooking } from "@/lib/booking";
import logo from "@/assets/eduzone-logo.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EduZone Academy | اتعلم النهارده وابني مستقبلك بكرة" },
      { name: "description", content: "Online languages, programming and educational skills courses for children, teens and adults — EduZone Academy." },
      { property: "og:title", content: "EduZone Academy — Learn Today, Build Your Tomorrow" },
      { property: "og:description", content: "Online languages, technology and educational skills courses for all ages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(settingsQuery),
    context.queryClient.ensureQueryData(categoriesQuery),
  ]),
  component: Home,
});

const FLOATERS = [
  { Icon: Languages, cls: "top-[8%] start-[6%]", d: 0 },
  { Icon: Code2, cls: "top-[18%] end-[4%]", d: 1.2 },
  { Icon: Calculator, cls: "bottom-[18%] start-[2%]", d: 0.6 },
  { Icon: Palette, cls: "bottom-[6%] end-[10%]", d: 1.8 },
  { Icon: Globe2, cls: "top-[48%] end-[-2%]", d: 2.4 },
];

function Hero() {
  const { t, lang } = useLang();
  const { openBooking } = useBooking();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const banner = pick(s, "banner", lang);
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 600], [0, 120]);
  const y2 = useTransform(scrollY, [0, 600], [0, -80]);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  return (
    <section className="relative -mt-18 overflow-hidden pt-18">
      <div className="absolute inset-0 bg-hero" />
      <motion.div style={{ y: y1 }} className="absolute -top-32 end-[-10%] h-[520px] w-[520px] rounded-full bg-primary/20 blur-3xl" />
      <motion.div style={{ y: y2 }} className="absolute bottom-[-20%] start-[-10%] h-[420px] w-[420px] rounded-full bg-chart-2/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="ez-glow ez-glow-a" />
        <div className="ez-glow ez-glow-b" />
      </div>
      <div className="relative container mx-auto grid items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-2">
        <div>
          {banner ? (
            <p className="mb-4 inline-flex rounded-full bg-primary/15 px-4 py-1.5 text-sm font-semibold text-primary">{banner}</p>
          ) : null}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Badge variant="outline" className="glass gap-1.5 rounded-full px-4 py-1.5 text-sm"><Sparkles className="h-3.5 w-3.5 text-primary" />{t("hero_badge")}</Badge>
          </motion.div>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] sm:text-5xl lg:text-6xl">
            <WordsReveal
              text={pick(s, "hero_title", lang) || t("final_title")}
              wordClassName="text-gradient-gold"
              delay={0.15}
              stagger={0.1}
            />
          </h1>
          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {pick(s, "hero_desc", lang)}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 rounded-full bg-gradient-gold px-7 text-primary-foreground shadow-elegant hover:opacity-90">
              <Link to="/courses">{t("cta_explore")} <Arrow className="h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" onClick={() => openBooking()} className="h-12 rounded-full px-7 glass">
              {t("cta_join")}
            </Button>
          </motion.div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-md">
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="absolute inset-[12%]">
            <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-gold opacity-40 blur-2xl" />
            <div className="relative h-full w-full rotate-3 overflow-hidden rounded-[2.5rem] border border-primary/40 shadow-elegant transition-transform duration-700 hover:rotate-0">
              {heroImageFailed ? (
                <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/30 to-transparent p-6 text-center">
                  <span className="font-display text-2xl font-bold text-gradient-gold">EduZone Academy</span>
                </div>
              ) : (
                <img src={logo.url} alt="EduZone Academy" fetchPriority="high" onError={() => setHeroImageFailed(true)} className="h-full w-full object-cover" />
              )}
            </div>
          </motion.div>
          {FLOATERS.map(({ Icon, cls, d }, i) => (
            <motion.div key={i} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 + i * 0.1 }} className={`absolute ${cls}`}>
              <div className="animate-float glass flex h-14 w-14 items-center justify-center rounded-2xl shadow-soft" style={{ animationDelay: `${d}s` }}>
                <Icon className="h-6 w-6 text-primary" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const { t } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const items: { v: number | null | undefined; k: TKey; Icon: typeof Users }[] = [
    { v: s?.stat_students, k: "stat_students", Icon: Users },
    { v: s?.stat_courses, k: "stat_courses", Icon: BookOpen },
    { v: s?.stat_instructors, k: "stat_instructors", Icon: Award },
    { v: s?.stat_programs, k: "stat_programs", Icon: Map },
  ];
  return (
    <section className="container mx-auto px-4">
      <div className="glass grid grid-cols-2 gap-6 rounded-3xl p-8 shadow-soft md:grid-cols-4">
        {items.map(({ v, k, Icon }, i) => (
          <Reveal key={k} delay={i * 0.08} className="text-center">
            <Icon className="mx-auto h-7 w-7 text-primary" />
            <div className="mt-3 text-3xl font-extrabold md:text-4xl">
              {v != null ? <>+<Counter value={v} /></> : <span className="text-muted-foreground text-2xl">{t("stat_soon")}</span>}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{t(k)}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Featured() {
  const { t, lang } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const { data, isLoading } = useQuery(coursesQuery);
  const featured = (data ?? []).filter((c) => c.is_featured).slice(0, 8);
  return (
    <section className="container mx-auto px-4 py-24">
      <SectionTitle title={pick(s, "featured_title", lang) || t("featured_title")} sub={pick(s, "featured_sub", lang) || t("featured_sub")} />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? Array.from({ length: 4 }, (_, i) => <CourseCardSkeleton key={i} />) : featured.map((c, i) => <CourseCard key={c.id} course={c} index={i} />)}
      </div>
      <div className="mt-10 text-center">
        <Button asChild variant="outline" className="rounded-full"><Link to="/courses">{t("view_all")}</Link></Button>
      </div>
    </section>
  );
}

const CAT_STYLE: Record<string, { to: "/languages" | "/technology" | "/skills"; Icon: typeof Languages; emoji: string; grad: string }> = {
  languages: { to: "/languages", Icon: Languages, emoji: "🌍", grad: "from-chart-2/40" },
  technology: { to: "/technology", Icon: Code2, emoji: "💻", grad: "from-chart-5/40" },
  skills: { to: "/skills", Icon: Palette, emoji: "🎨", grad: "from-chart-3/40" },
};

function Categories() {
  const { t, lang } = useLang();
  const { data: cats } = useSuspenseQuery(categoriesQuery);
  return (
    <section className="container mx-auto px-4 pb-24">
      <SectionTitle title={t("categories_title")} sub={t("categories_sub")} />
      <div className="grid gap-6 md:grid-cols-3">
        {cats.filter((c) => !c.parent_id).map((c, i) => {
          const st = CAT_STYLE[c.slug];
          const inner = (
            <motion.div whileHover={{ y: -8, rotate: -0.5 }} className={`group relative h-full overflow-hidden rounded-3xl border bg-linear-to-br ${st?.grad ?? "from-primary/30"} to-card p-8 shadow-soft`}>
              {c.image_url && <img src={c.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-20" />}
              <div className="relative">
                <span className="text-6xl transition-transform duration-500 group-hover:scale-125 inline-block">{st?.emoji ?? "📚"}</span>
                <h3 className="mt-6 text-2xl font-bold">{pick(c, "name", lang)}</h3>
                <p className="mt-2 text-muted-foreground">{pick(c, "description", lang)}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold text-primary">{t("explore")} {lang === "ar" ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</span>
              </div>
            </motion.div>
          );
          return (
            <Reveal key={c.id} delay={i * 0.1}>
              {st ? <Link to={st.to} className="block h-full">{inner}</Link> : <Link to="/courses" className="block h-full">{inner}</Link>}
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function WhyUs() {
  const { t, lang } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const items: [typeof Award, TKey, TKey][] = [
    [Award, "why_1", "why_1d"], [Wifi, "why_2", "why_2d"], [Users, "why_3", "why_3d"], [Clock, "why_4", "why_4d"],
    [BookOpen, "why_5", "why_5d"], [Headphones, "why_6", "why_6d"], [Map, "why_7", "why_7d"],
  ];
  return (
    <section className="relative overflow-hidden bg-ink py-24 text-ink-foreground">
      <div className="absolute inset-0 bg-grid opacity-50" />
      <div className="relative container mx-auto px-4">
        <SectionTitle title={pick(s, "why_title", lang) || t("why_title")} sub={t("why_sub")} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([Icon, k, d], i) => (
            <Reveal key={k} delay={i * 0.06} className={i === 6 ? "sm:col-span-2 lg:col-span-1" : ""}>
              <div className="group h-full rounded-3xl border border-primary/15 bg-card/5 p-6 backdrop-blur transition-colors hover:border-primary/50">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-gold text-primary-foreground transition-transform group-hover:scale-110"><Icon className="h-6 w-6" /></div>
                <h3 className="mt-5 text-lg font-bold font-sans">{t(k)}</h3>
                <p className="mt-2 text-sm opacity-70">{t(d)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Offers() {
  const { t, lang } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const { data = [] } = useQuery(offersQuery);
  return (
    <section className="container mx-auto px-4 py-24">
      <SectionTitle title={pick(s, "offers_title", lang) || t("offers_title")} sub={t("offers_sub")} />
      {data.length === 0 ? (
        <Reveal className="mx-auto max-w-xl rounded-3xl border border-dashed p-10 text-center text-muted-foreground">{t("no_offers")}</Reveal>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.slice(0, 3).map((o, i) => <OfferCard key={o.id} offer={o} index={i} />)}
        </div>
      )}
      {data.length > 3 && <div className="mt-8 text-center"><Button asChild variant="outline" className="rounded-full"><Link to="/offers">{t("view_all")}</Link></Button></div>}
    </section>
  );
}

function Testimonials() {
  const { t } = useLang();
  const { data = [] } = useQuery(testimonialsQuery);
  return (
    <section className="container mx-auto px-4 pb-24">
      <SectionTitle title={t("testimonials_title")} />
      {data.length === 0 ? (
        <Reveal className="mx-auto max-w-xl rounded-3xl border border-dashed p-10 text-center text-muted-foreground">{t("no_testimonials")}</Reveal>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.map((r, i) => (
            <Reveal key={r.id} delay={(i % 3) * 0.08}>
              <figure className="h-full rounded-3xl border bg-card p-6 shadow-soft">
                <div className="flex gap-0.5">{Array.from({ length: 5 }, (_, j) => <Star key={j} className={`h-4 w-4 ${j < r.rating ? "fill-primary text-primary" : "text-muted"}`} />)}</div>
                <blockquote className="mt-4 leading-relaxed">“{r.content}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-gold font-bold text-primary-foreground">{r.author_name.slice(0, 1)}</span>
                  <span><span className="block font-semibold">{r.author_name}</span>{r.author_role && <span className="text-xs text-muted-foreground">{r.author_role}</span>}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

function FinalCta() {
  const { t, lang } = useLang();
  const { openBooking } = useBooking();
  const { data: s } = useSuspenseQuery(settingsQuery);
  return (
    <section className="container mx-auto px-4">
      <Reveal className="relative overflow-hidden rounded-[2.5rem] bg-gradient-gold p-10 text-center text-primary-foreground shadow-elegant md:p-16">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative">
          <h2 className="text-3xl font-extrabold md:text-5xl">{pick(s, "cta1", lang) || t("final_title")}</h2>
          <p className="mx-auto mt-4 max-w-xl opacity-80">{pick(s, "cta2", lang) || t("final_sub")}</p>
          <Button size="lg" onClick={() => openBooking()} className="mt-8 h-12 rounded-full bg-ink px-8 text-ink-foreground hover:bg-ink/90">
            {t("final_cta")}
          </Button>
        </div>
      </Reveal>
    </section>
  );
}

function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <Featured />
      <Categories />
      <WhyUs />
      <Offers />
      <Testimonials />
      <FinalCta />
    </>
  );
}
