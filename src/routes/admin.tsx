import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  BookOpen,
  CalendarCheck,
  ExternalLink,
  Home,
  Info,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Package,
  Phone,
  Settings,
  Star,
  Tag,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLang, type TKey } from "@/lib/i18n";
import { useSignOut } from "@/components/site/Navbar";
import { Overview } from "@/components/admin/Overview";
import { CoursesAdmin } from "@/components/admin/CoursesAdmin";
import { CategoriesAdmin } from "@/components/admin/CategoriesAdmin";
import { StudentsAdmin } from "@/components/admin/StudentsAdmin";
import { BookingsAdmin } from "@/components/admin/BookingsAdmin";
import { OffersAdmin } from "@/components/admin/OffersAdmin";
import { TestimonialsAdmin } from "@/components/admin/TestimonialsAdmin";
import { MessagesAdmin } from "@/components/admin/MessagesAdmin";
import { SettingsAdmin } from "@/components/admin/SettingsAdmin";

const SECTIONS = ["overview", "courses", "categories", "students", "bookings", "offers", "testimonials", "messages", "about", "contact", "homepage", "settings"] as const;
type Section = (typeof SECTIONS)[number];

export const Route = createFileRoute("/admin")({
  validateSearch: z.object({ s: z.enum(SECTIONS).optional() }),
  head: () => ({
    meta: [
      { title: "لوحة الإدارة | EduZone Academy" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const NAV: { id: Section; label: TKey; Icon: typeof Users }[] = [
  { id: "overview", label: "a_overview", Icon: LayoutDashboard },
  { id: "courses", label: "a_courses", Icon: BookOpen },
  { id: "categories", label: "a_categories", Icon: Tag },
  { id: "students", label: "a_students", Icon: Users },
  { id: "bookings", label: "a_bookings", Icon: CalendarCheck },
  { id: "offers", label: "a_offers", Icon: Package },
  { id: "testimonials", label: "a_testimonials", Icon: Star },
  { id: "messages", label: "a_messages", Icon: Mail },
  { id: "about", label: "a_about_us", Icon: Info },
  { id: "contact", label: "a_contact_info", Icon: Phone },
  { id: "homepage", label: "a_homepage", Icon: Home },
  { id: "settings", label: "a_website_settings", Icon: Settings },
];

function AdminPage() {
  const { t } = useLang();
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const signOut = useSignOut();
  const section: Section = search.s ?? "overview";

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("must_change_password").eq("id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (loading) return;
    if (!user || !isAdmin) {
      void navigate({ to: "/login", replace: true });
      return;
    }
    if (profile?.must_change_password) void navigate({ to: "/reset-password", replace: true });
  }, [loading, user, isAdmin, profile, navigate]);

  if (loading || !user || !isAdmin || profile?.must_change_password) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        {t("a_guard_checking")}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold md:text-3xl">{t("a_title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/">
              <ExternalLink className="h-4 w-4" /> {t("a_open_site")}
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" /> {t("nav_logout")}
          </Button>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label={t("a_title")} className="-mx-1 flex gap-2 overflow-x-auto pb-2 lg:mx-0 lg:sticky lg:top-24 lg:h-fit lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map(({ id, label, Icon }) => (
            <Link
              key={id}
              to="/admin"
              search={{ s: id }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                section === id ? "bg-gradient-gold text-primary-foreground shadow-soft" : "bg-card hover:bg-accent"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t(label)}
            </Link>
          ))}
        </nav>

        <div className="min-w-0">
          {section === "overview" && <Overview />}
          {section === "courses" && <CoursesAdmin />}
          {section === "categories" && <CategoriesAdmin />}
          {section === "students" && <StudentsAdmin />}
          {section === "bookings" && <BookingsAdmin />}
          {section === "offers" && <OffersAdmin />}
          {section === "testimonials" && <TestimonialsAdmin />}
          {section === "messages" && <MessagesAdmin />}
          {section === "about" && <SettingsAdmin groupId="about" />}
          {section === "contact" && <SettingsAdmin groupId="contact" />}
          {section === "homepage" && <SettingsAdmin groupId="homepage" />}
          {section === "settings" && <SettingsAdmin groupId="settings" />}
        </div>
      </div>
    </div>
  );
}
