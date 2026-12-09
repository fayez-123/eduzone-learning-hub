import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "./Reveal";
import { Countdown } from "./Countdown";
import { pick, useLang } from "@/lib/i18n";
import { useBooking } from "@/lib/booking";
import { formatPrice, type OfferWithCourse } from "@/lib/queries";

export function OfferCard({ offer, index = 0 }: { offer: OfferWithCourse; index?: number }) {
  const { t, lang } = useLang();
  const { openBooking } = useBooking();
  const orig = formatPrice(offer.original_price, t("egp"));
  const disc = formatPrice(offer.discounted_price, t("egp"));
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <Reveal delay={index * 0.08}>
      <article className="group relative h-full overflow-hidden rounded-3xl border border-primary/30 bg-card shadow-soft transition-shadow hover:shadow-elegant">
        <div className="absolute -top-16 -end-16 h-40 w-40 rounded-full bg-gradient-gold opacity-30 blur-2xl transition-opacity group-hover:opacity-60" />
        {offer.image_url && !imageFailed && (
          <img
            src={offer.image_url}
            alt={pick(offer, "title", lang)}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="aspect-[16/9] w-full object-cover"
          />
        )}
        <div className="relative p-6">
          {offer.discount_percent != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-gold px-3 py-1 text-sm font-bold text-primary-foreground"><Tag className="h-3.5 w-3.5" />{Number(offer.discount_percent)}% {t("off")}</span>
          )}
          <h3 className="mt-4 text-xl font-bold">{pick(offer, "title", lang)}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{pick(offer, "description", lang)}</p>
          {pick(offer, "package", lang) && <p className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{pick(offer, "package", lang)}</p>}
          {offer.courses && (
            <Link to="/courses/$slug" params={{ slug: offer.courses.slug }} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">{pick(offer.courses, "title", lang)}</Link>
          )}
          <div className="mt-4 flex items-baseline gap-2">
            {disc && <span className="text-2xl font-extrabold text-primary">{disc}</span>}
            {orig && <span className="text-sm line-through text-muted-foreground">{orig}</span>}
          </div>
          {offer.end_date && <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><CalendarClock className="h-3.5 w-3.5" />{t("ends")}: {new Date(offer.end_date).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</p>}
          {offer.show_countdown && offer.end_date && <Countdown end={offer.end_date} />}
          <Button className="mt-5 w-full bg-gradient-gold text-primary-foreground" onClick={() => openBooking(offer.course_id ?? undefined, offer.id)}>{t("book_now")}</Button>
        </div>
      </article>
    </Reveal>
  );
}
