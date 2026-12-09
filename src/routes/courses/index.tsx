import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useLang } from "@/lib/i18n";
import { courseSearchSchema } from "@/lib/course-search";
import { coursesQuery } from "@/lib/queries";
import { PageHero } from "@/components/site/PageHero";
import { CourseBrowser } from "@/components/site/CourseBrowser";

export const Route = createFileRoute("/courses/")({
  validateSearch: courseSearchSchema,
  head: () => ({
    meta: [
      { title: "All Courses | EduZone Academy" },
      { name: "description", content: "Browse every EduZone Academy online course: languages, technology and educational skills." },
      { property: "og:title", content: "All Courses | EduZone Academy" },
      { property: "og:description", content: "Browse every EduZone Academy online course: languages, technology and educational skills." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(coursesQuery),
  component: Page,
});

function Decor() { return null; }

function Page() {
  const { t } = useLang();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <PageHero title={t("courses_title")} desc={t("courses_desc")}>
        <Decor />
      </PageHero>
      <section className="">
        <div className="container mx-auto px-4 py-16">
          <CourseBrowser search={search} onSearch={(s) => navigate({ search: s, replace: true })} />
        </div>
      </section>
    </>
  );
}
