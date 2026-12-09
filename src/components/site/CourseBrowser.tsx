import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLang, type TKey } from "@/lib/i18n";
import { coursesQuery } from "@/lib/queries";
import type { CourseSearch } from "@/lib/course-search";
import { CourseCard, CourseCardSkeleton } from "./CourseCard";

const FILTERS: { key: "level" | "aud"; v: string; k: TKey }[] = [
  { key: "level", v: "beginner", k: "beginner" },
  { key: "level", v: "intermediate", k: "intermediate" },
  { key: "level", v: "advanced", k: "advanced" },
  { key: "aud", v: "children", k: "children" },
  { key: "aud", v: "adults", k: "adults" },
];

export function CourseBrowser({ categorySlug, search, onSearch, dark = false }: { categorySlug?: string; search: CourseSearch; onSearch: (s: CourseSearch) => void; dark?: boolean }) {
  const { t } = useLang();
  const { data, isLoading } = useQuery(coursesQuery);
  const q = (search.q ?? "").toLowerCase();
  const list = (data ?? []).filter((c) =>
    (!categorySlug || c.categories?.slug === categorySlug) &&
    (!search.level || c.levels.includes(search.level)) &&
    (!search.aud || c.audiences.includes(search.aud)) &&
    (!q || `${c.title_ar} ${c.title_en} ${c.short_ar ?? ""} ${c.short_en ?? ""}`.toLowerCase().includes(q)),
  );
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-medium transition-all ${active ? "bg-gradient-gold text-primary-foreground border-transparent shadow-elegant" : dark ? "border-primary/30 hover:border-primary text-ink-foreground" : "bg-card hover:border-primary"}`;
  const toggle = (key: "level" | "aud", v: string) => {
    const next: CourseSearch = { ...search };
    if (next[key] === v) delete next[key]; else next[key] = v;
    onSearch(next);
  };
  return (
    <div>
      <div className="mb-10 flex flex-col items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search.q ?? ""}
            onChange={(e) => { const next: CourseSearch = { ...search }; if (e.target.value) next.q = e.target.value; else delete next.q; onSearch(next); }}
            placeholder={t("search_courses")}
            className="h-12 rounded-full ps-10 bg-card text-foreground"
          />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button className={chip(!search.level && !search.aud)} onClick={() => onSearch(search.q ? { q: search.q } : {})}>{t("all")}</button>
          {FILTERS.map((f) => <button key={f.v} className={chip(search[f.key] === f.v)} onClick={() => toggle(f.key, f.v)}>{t(f.k)}</button>)}
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading ? Array.from({ length: 8 }, (_, i) => <CourseCardSkeleton key={i} />) : list.map((c, i) => <CourseCard key={c.id} course={c} index={i} dark={dark} />)}
      </div>
      {!isLoading && list.length === 0 && <p className="py-16 text-center text-muted-foreground">{t("no_courses")}</p>}
    </div>
  );
}
