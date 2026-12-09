import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Clock, Signal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { useBooking } from "@/lib/booking";
import { formatPrice, type CourseWithCat } from "@/lib/queries";

const HUES = ["from-primary/30", "from-chart-2/30", "from-chart-3/30", "from-chart-4/30", "from-chart-5/30"];

export function CourseCard({ course, index = 0, dark = false }: { course: CourseWithCat; index?: number; dark?: boolean }) {
  const { t, lang } = useLang();
  const { openBooking } = useBooking();
  const price = formatPrice(course.price, t("egp"));
  const promo = formatPrice(course.promo_price, t("egp"));
  const hue = HUES[index % HUES.length] ?? "from-primary/30";
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <motion.article
      data-mascot-ledge="1"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: (index % 4) * 0.08 }}
      whileHover={{ y: -6 }}
      className={`group flex flex-col overflow-hidden rounded-3xl border shadow-soft transition-shadow hover:shadow-elegant ${dark ? "bg-card/10 border-primary/20 text-ink-foreground backdrop-blur" : "bg-card"}`}
    >
      <div className={`relative aspect-[16/10] overflow-hidden bg-linear-to-br ${hue} to-transparent`}>
        {course.image_url && !imageFailed ? (
          <img
            src={course.image_url}
            alt={pick(course, "title", lang)}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-7xl drop-shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">{course.icon ?? "📘"}</span>
          </div>
        )}
        {course.categories && (
          <Badge className="absolute top-3 start-3 glass text-foreground">{pick(course.categories, "name", lang)}</Badge>
        )}
        {promo && <Badge className="absolute top-3 end-3 bg-gradient-gold text-primary-foreground">{t("nav_offers")}</Badge>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold">{pick(course, "title", lang)}</h3>
        <p className={`mt-2 line-clamp-2 text-sm ${dark ? "opacity-70" : "text-muted-foreground"}`}>{pick(course, "short", lang)}</p>
        <div className={`mt-4 flex flex-wrap gap-3 text-xs ${dark ? "opacity-70" : "text-muted-foreground"}`}>
          {course.levels.length > 0 && (
            <span className="flex items-center gap-1"><Signal className="h-3.5 w-3.5" />{course.levels.map((l) => t(l as TKey)).join(" · ")}</span>
          )}
          {pick(course, "duration", lang) && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{pick(course, "duration", lang)}</span>}
        </div>
        <div className="mt-4 flex items-baseline gap-2">
          {promo ? (
            <>
              <span className="text-lg font-bold text-primary">{promo}</span>
              <span className="text-sm line-through opacity-60">{price}</span>
            </>
          ) : price ? (
            <span className="text-lg font-bold text-primary">{price}</span>
          ) : (
            <span className="text-sm font-medium text-primary">{t("price_contact")}</span>
          )}
        </div>
        <div className="mt-auto pt-5 grid grid-cols-2 gap-2">
          <Button asChild variant="outline" className={dark ? "bg-transparent border-primary/40 text-ink-foreground hover:bg-primary/10 hover:text-ink-foreground" : ""}>
            <Link to="/courses/$slug" params={{ slug: course.slug }}>{t("view_details")}</Link>
          </Button>
          <Button onClick={() => openBooking(course.id)} className="bg-gradient-gold text-primary-foreground hover:opacity-90">{t("book_now")}</Button>
        </div>
      </div>
    </motion.article>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card">
      <div className="aspect-[16/10] animate-pulse bg-muted" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-9 w-full animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
