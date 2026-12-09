import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { courseSearchSchema } from "@/lib/course-search";
import { coursesQuery } from "@/lib/queries";
import { PageHero } from "@/components/site/PageHero";
import { CourseBrowser } from "@/components/site/CourseBrowser";

export const Route = createFileRoute("/technology")({
  validateSearch: courseSearchSchema,
  head: () => ({
    meta: [
      { title: "Technology & Programming Courses | EduZone Academy" },
      { name: "description", content: "Python, C++, web development, JavaScript, AI, machine learning, Scratch and mobile apps — online for kids, teens and adults." },
      { property: "og:title", content: "Technology & Programming Courses | EduZone Academy" },
      { property: "og:description", content: "Python, C++, web development, JavaScript, AI, machine learning, Scratch and mobile apps — online for kids, teens and adults." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(coursesQuery),
  component: Page,
});

const CODE = ["def learn(): return \"future\"", "const skills = [\"AI\", \"Web\", \"Apps\"];", "#include <iostream>", "for (let i = 0; i < dreams; i++) build();", "print(\"Hello, EduZone!\")", "<html><body>Create</body></html>", "model.fit(data, epochs=10)", "if (curious) { keepCoding(); }"];
const SYMBOLS = ["</>", "{ }", "=>", "#", "()", "[]"];
function Decor() {
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.12] font-mono text-sm text-primary" dir="ltr">
        <div className="animate-code space-y-3 p-6">{[...CODE, ...CODE, ...CODE, ...CODE].map((l, i) => <div key={i} style={{ paddingInlineStart: `${(i * 37) % 60}%` }}>{l}</div>)}</div>
      </div>
      <div className="relative mt-10 flex flex-wrap justify-center gap-3" dir="ltr">
        {SYMBOLS.map((s, i) => (
          <motion.span key={s} initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.08 }} className="animate-float flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-card/10 font-mono text-lg font-bold text-primary backdrop-blur" style={{ animationDelay: `${i * 0.5}s` }}>{s}</motion.span>
        ))}
      </div>
    </>
  );
}

function Page() {
  const { t } = useLang();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHero title={t("tech_title")} desc={t("tech_desc")} variant="tech">
        <Decor />
      </PageHero>
      <section className="bg-ink text-ink-foreground">
        <div className="container mx-auto px-4 py-16">
          <CourseBrowser categorySlug="technology" dark search={search} onSearch={(s) => navigate({ search: s, replace: true })} />
        </div>
      </section>
    </>
  );
}
