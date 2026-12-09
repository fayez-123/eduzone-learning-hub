import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { courseSearchSchema } from "@/lib/course-search";
import { coursesQuery } from "@/lib/queries";
import { PageHero } from "@/components/site/PageHero";
import { CourseBrowser } from "@/components/site/CourseBrowser";

export const Route = createFileRoute("/languages")({
  validateSearch: courseSearchSchema,
  head: () => ({
    meta: [
      { title: "Language Courses | EduZone Academy" },
      { name: "description", content: "Online English, German, French, Turkish, Spanish, Chinese, Italian and Japanese courses for all ages." },
      { property: "og:title", content: "Language Courses | EduZone Academy" },
      { property: "og:description", content: "Online English, German, French, Turkish, Spanish, Chinese, Italian and Japanese courses for all ages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(coursesQuery),
  component: Page,
});

const FLAGS = ["🇬🇧","🇩🇪","🇫🇷","🇹🇷","🇪🇸","🇨🇳","🇮🇹","🇯🇵"];
function Decor() {
  return (
    <div className="mt-10 flex flex-wrap justify-center gap-3">
      {FLAGS.map((f, i) => (
        <motion.span key={f} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.06 }} className="glass animate-float flex h-14 w-14 items-center justify-center rounded-2xl text-3xl shadow-soft" style={{ animationDelay: `${i * 0.4}s` }}>{f}</motion.span>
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
      <PageHero title={t("lang_title")} desc={t("lang_desc")}>
        <Decor />
      </PageHero>
      <section className="">
        <div className="container mx-auto px-4 py-16">
          <CourseBrowser categorySlug="languages" search={search} onSearch={(s) => navigate({ search: s, replace: true })} />
        </div>
      </section>
    </>
  );
}
