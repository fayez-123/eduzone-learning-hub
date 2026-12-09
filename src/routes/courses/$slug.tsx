import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, GraduationCap, Heart, Layers, MonitorPlay, Target, User, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { courseQuery, formatPrice, offersQuery } from "@/lib/queries";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { useBooking } from "@/lib/booking";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Reveal } from "@/components/site/Reveal";
import { Markdown } from "@/components/site/Markdown";
import { OfferCard } from "@/components/site/OfferCard";

export const Route = createFileRoute("/courses/$slug")({
  loader: async ({ context, params }) => {
    const c = await context.queryClient.ensureQueryData(courseQuery(params.slug));
    if (!c) throw notFound();
    return c;
  },
  head: ({ loaderData }) => loaderData ? {
    meta: [
      { title: `${loaderData.title_en} | ${loaderData.title_ar} — EduZone Academy` },
      { name: "description", content: loaderData.short_en ?? loaderData.short_ar ?? "EduZone Academy course" },
      { property: "og:title", content: `${loaderData.title_en} — EduZone Academy` },
      { property: "og:description", content: loaderData.short_en ?? "" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData.image_url?.startsWith("https://") ? [{ property: "og:image", content: loaderData.image_url }, { name: "twitter:image", content: loaderData.image_url }] : []),
    ],
  } : { meta: [{ title: "Course | EduZone Academy" }, { name: "robots", content: "noindex" }] },
  component: CoursePage,
  notFoundComponent: NotFound,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="container mx-auto p-20 text-center">{error instanceof Error ? error.message : String(error)}</div>,
});

function NotFound() {
  const { t } = useLang();
  return (
    <div className="container mx-auto px-4 py-32 text-center">
      <p className="text-xl">{t("not_found_course")}</p>
      <Button asChild className="mt-6"><Link to="/courses">{t("back_courses")}</Link></Button>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((x, i) => <li key={i} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span>{x}</span></li>)}
    </ul>
  );
}

function CoursePage() {
  const { slug } = Route.useParams();
  const { data: c } = useSuspenseQuery(courseQuery(slug));
  const { t, lang } = useLang();
  const { openBooking } = useBooking();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: offers = [] } = useQuery(offersQuery);
  const { data: fav } = useQuery({
    queryKey: ["fav", user?.id, c?.id],
    enabled: !!user && !!c,
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase
        .from("favorites")
        .select("course_id")
        .eq("course_id", c!.id)
        .eq("user_id", user.id)
        .maybeSingle();
      return !!data;
    },
  });
  if (!c) return <NotFound />;
  const L = (f: string) => pick(c, f, lang);
  const arr = (f: string) => ((c as unknown as Record<string, string[]>)[`${f}_${lang}`] ?? []).filter(Boolean);
  const price = formatPrice(c.price, t("egp"));
  const promo = formatPrice(c.promo_price, t("egp"));
  const packages = (Array.isArray(c.packages) ? c.packages : []) as { name?: string; price?: string }[];
  const faq = (Array.isArray(c.faq) ? c.faq : []) as Record<string, string>[];
  const courseOffers = offers.filter((o) => o.course_id === c.id);

  async function toggleFav() {
    if (!user) { toast.info(t("login_to_fav")); return; }
    if (fav) {
      const { error } = await supabase.from("favorites").delete().eq("course_id", c!.id).eq("user_id", user.id);
      if (error) { toast.error(error.message); return; }
    } else {
      const { error } = await supabase.from("favorites").insert({ course_id: c!.id, user_id: user.id });
      if (error) { toast.error(error.message); return; }
    }
    await qc.invalidateQueries({ queryKey: ["fav"] });
    await qc.invalidateQueries({ queryKey: ["favorites"] });
    await qc.invalidateQueries({ queryKey: ["favorites-count"] });
  }

  const facts: [typeof Clock, TKey, string][] = [
    [Clock, "duration", L("duration")],
    [Layers, "sessions", c.sessions ? String(c.sessions) : ""],
    [GraduationCap, "levels", c.levels.map((l) => t(l as TKey)).join(" · ")],
    [Users, "age_group", c.age_group ?? ""],
    [MonitorPlay, "online", c.is_online ? t("online_available") : ""],
    [User, "instructor", L("instructor")],
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-hero">
        <div className="container mx-auto grid gap-10 px-4 py-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {c.categories && <Badge variant="outline" className="glass">{pick(c.categories, "name", lang)}</Badge>}
            <h1 className="mt-4 text-4xl font-extrabold md:text-5xl">{c.icon} {L("title")}</h1>
            <p className="mt-4 text-lg text-muted-foreground">{L("short")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" className="rounded-full bg-gradient-gold text-primary-foreground shadow-elegant" onClick={() => openBooking(c.id)}>{t("book_course")}</Button>
              <Button size="lg" variant="outline" className="rounded-full glass" onClick={toggleFav}>
                <Heart className={`h-4 w-4 ${fav ? "fill-primary text-primary" : ""}`} /> {fav ? t("unfavorite") : t("favorite")}
              </Button>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="overflow-hidden rounded-3xl border shadow-elegant">
            {c.image_url ? <img src={c.image_url} alt={L("title")} fetchPriority="high" className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center bg-linear-to-br from-primary/30 to-card text-9xl">{c.icon ?? "📘"}</div>}
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto grid gap-10 px-4 py-14 lg:grid-cols-[1fr_360px]">
        <div className="space-y-12 min-w-0">
          {(L("intro") || L("description")) && (
            <Reveal>
              <h2 className="text-2xl font-bold">{t("about_course")}</h2>
              <div className="mt-4 space-y-4 text-muted-foreground leading-relaxed">
                {L("intro") && <p>{L("intro")}</p>}
                <Markdown source={L("description")} />
              </div>
            </Reveal>
          )}
          {arr("learn").length > 0 && <Reveal><h2 className="mb-5 text-2xl font-bold">{t("what_learn")}</h2><List items={arr("learn")} /></Reveal>}
          {arr("objectives").length > 0 && <Reveal><h2 className="mb-5 flex items-center gap-2 text-2xl font-bold"><Target className="h-6 w-6 text-primary" />{t("objectives")}</h2><List items={arr("objectives")} /></Reveal>}
          {arr("skills").length > 0 && (
            <Reveal><h2 className="mb-5 text-2xl font-bold">{t("skills_gain")}</h2>
              <div className="flex flex-wrap gap-2">{arr("skills").map((s) => <Badge key={s} className="bg-accent text-accent-foreground px-3 py-1">{s}</Badge>)}</div>
            </Reveal>
          )}
          {L("content") && <Reveal><h2 className="mb-5 text-2xl font-bold">{t("course_content")}</h2><Markdown source={L("content")} /></Reveal>}
          {(L("audience") || L("requirements")) && (
            <Reveal className="grid gap-6 md:grid-cols-2">
              {L("audience") && <div className="rounded-3xl border bg-card p-6"><h3 className="font-bold text-lg">{t("target_audience")}</h3><p className="mt-2 text-muted-foreground">{L("audience")}</p></div>}
              {L("requirements") && <div className="rounded-3xl border bg-card p-6"><h3 className="font-bold text-lg">{t("requirements")}</h3><p className="mt-2 text-muted-foreground">{L("requirements")}</p></div>}
            </Reveal>
          )}
          {packages.length > 0 && (
            <Reveal><h2 className="mb-5 text-2xl font-bold">{t("packages")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">{packages.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-2xl border bg-card p-5"><span className="font-semibold">{p.name}</span><span className="font-bold text-primary">{p.price}</span></div>
              ))}</div>
            </Reveal>
          )}
          {courseOffers.length > 0 && (
            <div><h2 className="mb-5 text-2xl font-bold">{t("course_offers")}</h2><div className="grid gap-6 md:grid-cols-2">{courseOffers.map((o, i) => <OfferCard key={o.id} offer={o} index={i} />)}</div></div>
          )}
          {faq.length > 0 && (
            <Reveal><h2 className="mb-5 text-2xl font-bold">{t("faq")}</h2>
              <Accordion type="single" collapsible className="rounded-3xl border bg-card px-6">
                {faq.map((f, i) => (
                  <AccordionItem key={i} value={String(i)}>
                    <AccordionTrigger className="text-start">{f[`q_${lang}`] ?? f["q_ar"]}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{f[`a_${lang}`] ?? f["a_ar"]}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 h-fit rounded-3xl border bg-card p-6 shadow-soft">
          <div className="flex items-baseline gap-2">
            {promo ? <><span className="text-3xl font-extrabold text-primary">{promo}</span><span className="line-through text-muted-foreground">{price}</span></> : price ? <span className="text-3xl font-extrabold text-primary">{price}</span> : <span className="text-lg font-semibold text-primary">{t("price_contact")}</span>}
          </div>
          <ul className="mt-6 space-y-4">
            {facts.filter(([, , v]) => v).map(([Icon, k, v]) => (
              <li key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm"><Icon className="h-5 w-5 text-primary" /><span><span className="block text-muted-foreground">{t(k)}</span><span className="font-semibold">{v}</span></span></li>
            ))}
          </ul>
          <Button size="lg" className="mt-6 w-full bg-gradient-gold text-primary-foreground" onClick={() => openBooking(c.id)}>{t("book_course")}</Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">{t("booking_note")}</p>
        </aside>
      </div>
    </>
  );
}
