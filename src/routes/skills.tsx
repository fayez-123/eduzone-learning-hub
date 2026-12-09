import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { courseSearchSchema } from "@/lib/course-search";
import { coursesQuery } from "@/lib/queries";
import { PageHero } from "@/components/site/PageHero";
import { CourseBrowser } from "@/components/site/CourseBrowser";

export const Route = createFileRoute("/skills")({
  validateSearch: courseSearchSchema,
  head: () => ({
    meta: [
      { title: "Educational Skills Courses | EduZone Academy" },
      { name: "description", content: "Arabic language, mathematics, drawing, Holy Quran, UCMAS and Arabic calligraphy courses online." },
      { property: "og:title", content: "Educational Skills Courses | EduZone Academy" },
      { property: "og:description", content: "Arabic language, mathematics, drawing, Holy Quran, UCMAS and Arabic calligraphy courses online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(coursesQuery),
  component: Page,
});

const ICONS = ["📖","➗","🖌️","🕌","🧠","✒️"];
function Decor() {
  return (
    <div className="mt-10 flex flex-wrap justify-center gap-3">
      {ICONS.map((f, i) => (
        <motion.span key={f} initial={{ opacity: 0, rotate: -20 }} animate={{ opacity: 1, rotate: 0 }} transition={{ delay: 0.3 + i * 0.07 }} className="glass animate-float flex h-14 w-14 items-center justify-center rounded-full text-2xl shadow-soft" style={{ animationDelay: `${i * 0.6}s` }}>{f}</motion.span>
      ))}
    </div>
  );
}

function Page() {
  const { t } = useLang();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHero title={t("skills_title")} desc={t("skills_desc")}>
        <Decor />
      </PageHero>
      <section className="">
        <div className="container mx-auto px-4 py-16">
          <CourseBrowser categorySlug="skills" search={search} onSearch={(s) => navigate({ search: s, replace: true })} />
        </div>
      </section>
    </>
  );
}
