import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/PageHero";
import { OfferCard } from "@/components/site/OfferCard";
import { Reveal } from "@/components/site/Reveal";
import { offersQuery, settingsQuery } from "@/lib/queries";
import { pick, useLang } from "@/lib/i18n";

export const Route = createFileRoute("/offers")({
  head: () => ({
    meta: [
      { title: "العروض والخصومات | EduZone Academy" },
      { name: "description", content: "عروض وخصومات لفترة محدودة على كورسات EduZone Academy. احجز قبل ما العرض ينتهي." },
      { property: "og:title", content: "Offers & Discounts | EduZone Academy" },
      { property: "og:description", content: "Limited-time discounts on selected EduZone Academy courses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(settingsQuery), context.queryClient.ensureQueryData(offersQuery)]),
  component: OffersPage,
});

function OffersPage() {
  const { t, lang } = useLang();
  const { data: s } = useSuspenseQuery(settingsQuery);
  const { data: offers = [] } = useQuery(offersQuery);

  return (
    <>
      <PageHero title={pick(s, "offers_title", lang) || t("offers_title")} desc={t("offers_page_desc")} />
      <section className="container mx-auto px-4 py-16">
        {offers.length === 0 ? (
          <Reveal className="mx-auto max-w-xl rounded-3xl border border-dashed p-10 text-center">
            <p className="text-muted-foreground">{t("no_offers")}</p>
            <Button asChild className="mt-6 rounded-full bg-gradient-gold text-primary-foreground">
              <Link to="/courses">{t("browse_courses")}</Link>
            </Button>
          </Reveal>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((o, i) => (
              <OfferCard key={o.id} offer={o} index={i} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
