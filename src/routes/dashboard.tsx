import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Bell, BookOpen, CalendarCheck, Check, Heart, KeyRound, LayoutDashboard, Loader2, MapPin, Moon, Settings, Sun, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { CourseCard } from "@/components/site/CourseCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useBooking } from "@/lib/booking";
import { takePendingBooking } from "@/lib/pending-booking";
import { pick, useLang, type TKey } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { coursesQuery, type Booking } from "@/lib/queries";
import { GOVERNORATES } from "@/lib/governorates";
import { cancelMyBooking } from "@/lib/student.functions";

const TABS = ["overview", "profile", "bookings", "favorites", "notifications", "settings"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/dashboard")({
  validateSearch: z.object({ tab: z.enum(TABS).optional() }),
  head: () => ({
    meta: [
      { title: "لوحتي | EduZone Academy" },
      { name: "description", content: "بياناتك وحجوزاتك وكورساتك المفضلة في EduZone Academy." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

const STATUS_KEY: Record<Booking["status"], TKey> = {
  pending: "st_pending",
  confirmed: "st_confirmed",
  contacted: "st_contacted",
  enrolled: "st_enrolled",
  cancelled: "st_cancelled",
};

const STATUS_STYLE: Record<Booking["status"], string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  confirmed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  contacted: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  enrolled: "border-primary/40 bg-primary/10 text-primary",
  cancelled: "border-destructive/40 bg-destructive/10 text-destructive",
};

const CANCELLABLE: Booking["status"][] = ["pending", "confirmed", "contacted"];

type MyBooking = Booking & { courses: { slug: string; title_ar: string; title_en: string } | null };

function DashboardPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const tab: Tab = search.tab ?? "overview";
  const { openBooking } = useBooking();
  const pendingRestored = useRef(false);

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/login", replace: true });
  }, [loading, user, navigate]);

  // A guest who left the booking dialog to create an account gets it back here.
  useEffect(() => {
    if (loading || !user || pendingRestored.current) return;
    const pending = takePendingBooking();
    if (!pending) return;
    pendingRestored.current = true;
    const timer = setTimeout(() => openBooking(pending.course_id, pending.offer_id), 700);
    return () => clearTimeout(timer);
  }, [loading, user, openBooking]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  const items: { id: Tab; label: TKey; Icon: typeof User }[] = [
    { id: "overview", label: "d_overview", Icon: LayoutDashboard },
    { id: "profile", label: "d_profile", Icon: User },
    { id: "bookings", label: "d_bookings", Icon: CalendarCheck },
    { id: "favorites", label: "d_favorites", Icon: Heart },
    { id: "notifications", label: "d_notifications", Icon: Bell },
    { id: "settings", label: "d_settings", Icon: Settings },
  ];

  return (
    <div className="container mx-auto px-4 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold md:text-4xl">{t("d_hello")}، {user.user_metadata["full_name"] ?? user.email}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("d_tab_hint")}</p>
        </div>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/courses">{t("browse_courses")}</Link>
        </Button>
      </header>

      <nav className="mt-8 flex gap-2 overflow-x-auto pb-2" aria-label={t("d_tab_hint")}>
        {items.map(({ id, label, Icon }) => (
          <Link
            key={id}
            to="/dashboard"
            search={{ tab: id }}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              tab === id ? "border-transparent bg-gradient-gold text-primary-foreground shadow-elegant" : "bg-card hover:border-primary"
            }`}
          >
            <Icon className="h-4 w-4" />
            {t(label)}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "overview" && <OverviewTab userId={user.id} onOpen={(next) => void navigate({ to: "/dashboard", search: { tab: next } })} />}
        {tab === "profile" && <ProfileTab userId={user.id} email={user.email ?? ""} />}
        {tab === "bookings" && <BookingsTab userId={user.id} />}
        {tab === "favorites" && <FavoritesTab userId={user.id} />}
        {tab === "notifications" && <NotificationsTab userId={user.id} />}
        {tab === "settings" && <SettingsTab />}
      </div>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-3xl border bg-card p-6 shadow-soft ${className}`}>{children}</div>;
}

function OverviewTab({ userId, onOpen }: { userId: string; onOpen: (tab: Tab) => void }) {
  const { t, lang } = useLang();
  const { data: bookings = [] } = useQuery({
    queryKey: ["my-bookings", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, courses(slug,title_ar,title_en)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as MyBooking[];
    },
  });
  const { data: favCount = 0 } = useQuery({
    queryKey: ["favorites-count", userId],
    queryFn: async () => {
      const { count } = await supabase.from("favorites").select("course_id", { count: "exact", head: true }).eq("user_id", userId);
      return count ?? 0;
    },
  });
  const active = bookings.filter((b) => b.status !== "cancelled");
  const latest = bookings[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CalendarCheck className="h-6 w-6 text-primary" />
          <p className="mt-3 text-3xl font-extrabold">{bookings.length}</p>
          <p className="text-sm text-muted-foreground">{t("d_bookings")}</p>
        </Card>
        <Card>
          <BookOpen className="h-6 w-6 text-primary" />
          <p className="mt-3 text-3xl font-extrabold">{active.length}</p>
          <p className="text-sm text-muted-foreground">{t("a_confirmed")}</p>
        </Card>
        <Card>
          <Heart className="h-6 w-6 text-primary" />
          <p className="mt-3 text-3xl font-extrabold">{favCount}</p>
          <p className="text-sm text-muted-foreground">{t("d_favorites")}</p>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{t("d_bookings")}</h2>
          <Button variant="outline" size="sm" className="rounded-full" onClick={() => onOpen("bookings")}>
            {t("view_all")}
          </Button>
        </div>
        {latest ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4">
            <div>
              <p className="font-semibold">{latest.courses ? pick(latest.courses, "title", lang) : latest.student_name}</p>
              <p className="text-xs text-muted-foreground">{new Date(latest.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</p>
            </div>
            <Badge variant="outline" className={STATUS_STYLE[latest.status]}>
              {t(STATUS_KEY[latest.status])}
            </Badge>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">{t("d_no_bookings")}</p>
        )}
      </Card>
    </div>
  );
}

function ProfileTab({ userId, email }: { userId: string; email: string }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: profile } = useQuery({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const [form, setForm] = useState({ full_name: "", phone: "", whatsapp: "", governorate: "", age: "" });

  useEffect(() => {
    if (!profile) return;
    setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      whatsapp: profile.whatsapp ?? "",
      governorate: profile.governorate ?? "",
      age: profile.age != null ? String(profile.age) : "",
    });
  }, [profile]);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((p) => ({ ...p, [key]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name.trim() || null,
        phone: form.phone.trim() || null,
        whatsapp: form.whatsapp.trim() || null,
        governorate: form.governorate || null,
        age: form.age.trim() ? Number(form.age) : null,
      })
      .eq("id", userId);
    setBusy(false);
    if (error) {
      toast.error(t("err_generic"));
      return;
    }
    toast.success(t("saved"));
    await qc.invalidateQueries({ queryKey: ["profile", userId] });
  }

  return (
    <Card className="max-w-2xl">
      <h2 className="text-lg font-bold">{t("d_my_data")}</h2>
      <form onSubmit={save} className="mt-5 grid gap-4 sm:grid-cols-2" noValidate>
        <Field label={t("f_name")} className="sm:col-span-2">
          <Input value={form.full_name} onChange={set("full_name")} maxLength={100} />
        </Field>
        <Field label={t("email")}>
          <Input dir="ltr" value={email} readOnly disabled />
        </Field>
        <Field label={t("f_phone")}>
          <Input dir="ltr" inputMode="tel" value={form.phone} onChange={set("phone")} maxLength={16} />
        </Field>
        <Field label={t("f_whatsapp")}>
          <Input dir="ltr" inputMode="tel" value={form.whatsapp} onChange={set("whatsapp")} maxLength={16} />
        </Field>
        <Field label={t("f_gov")}>
          <NativeSelect value={form.governorate} onChange={set("governorate")}>
            <option value="">{t("select")}</option>
            {GOVERNORATES.map(([ar, en]) => (
              <option key={en} value={en}>
                {lang === "ar" ? ar : en}
              </option>
            ))}
            <option value="Outside Egypt">{t("outside_egypt")}</option>
          </NativeSelect>
        </Field>
        <Field label={t("f_age")}>
          <Input inputMode="numeric" value={form.age} onChange={set("age")} maxLength={2} />
        </Field>
        <Button type="submit" disabled={busy} className="sm:col-span-2 bg-gradient-gold text-primary-foreground hover:opacity-90">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t("save")}
        </Button>
      </form>
    </Card>
  );
}

function BookingsTab({ userId }: { userId: string }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const { data = [], isLoading } = useQuery({
    queryKey: ["my-bookings", userId],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("bookings")
        .select("*, courses(slug,title_ar,title_en)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return rows as MyBooking[];
    },
  });

  async function cancel(id: string) {
    setBusyId(id);
    const result = await cancelMyBooking({ data: { id } });
    setBusyId(null);
    if (!result.ok) {
      toast.error(result.error === "not_cancellable" ? t("d_cancel_locked") : t("err_generic"));
      return;
    }
    toast.success(t("d_cancelled"));
    await qc.invalidateQueries({ queryKey: ["my-bookings", userId] });
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-muted-foreground">{t("d_no_bookings")}</p>
        <Button asChild className="mt-5 rounded-full">
          <Link to="/courses">{t("browse_courses")}</Link>
        </Button>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {data.map((b) => (
        <Card key={b.id} className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold">
                {b.courses ? (
                  <Link to="/courses/$slug" params={{ slug: b.courses.slug }} className="hover:text-primary">
                    {pick(b.courses, "title", lang)}
                  </Link>
                ) : (
                  b.student_name
                )}
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(b.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}
              </p>
            </div>
            <Badge variant="outline" className={STATUS_STYLE[b.status]}>
              {t(STATUS_KEY[b.status])}
            </Badge>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">{t("f_level")}</dt>
              <dd className="font-medium">{b.level ? t(b.level as TKey) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("f_schedule")}</dt>
              <dd className="font-medium">{b.schedule ? t(`sch_${b.schedule}` as TKey) : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("phone")}</dt>
              <dd className="font-medium" dir="ltr">
                {b.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("f_gov")}</dt>
              <dd className="font-medium">{b.governorate ?? "—"}</dd>
            </div>
          </dl>
          {CANCELLABLE.includes(b.status) ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="mt-1 w-fit text-destructive" disabled={busyId === b.id}>
                  {busyId === b.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {t("d_cancel_booking")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("d_cancel_confirm")}</AlertDialogTitle>
                  <AlertDialogDescription>{t("booking_note")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void cancel(b.id)}>{t("d_cancel_booking")}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </Card>
      ))}
    </div>
  );
}

function FavoritesTab({ userId }: { userId: string }) {
  const { t } = useLang();
  const { data: ids = [] } = useQuery<string[]>({
    queryKey: ["favorites", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("favorites").select("course_id").eq("user_id", userId);
      if (error) throw error;
      return data.map((r) => r.course_id);
    },
  });
  const { data: courses = [] } = useQuery(coursesQuery);
  const favoriteIds = Array.isArray(ids) ? ids : [];
  const list = courses.filter((c) => favoriteIds.includes(c.id));

  if (list.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-muted-foreground">{t("d_no_favs")}</p>
        <Button asChild className="mt-5 rounded-full">
          <Link to="/courses">{t("browse_courses")}</Link>
        </Button>
      </Card>
    );
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {list.map((c, i) => (
        <CourseCard key={c.id} course={c} index={i} />
      ))}
    </div>
  );
}

function NotificationsTab({ userId }: { userId: string }) {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["notifications", userId],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return rows;
    },
  });

  async function markRead(id: string) {
    await supabase.from("notifications").update({ is_read: true }).eq("id", id).eq("user_id", userId);
    await qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }

  async function markAll() {
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
    await qc.invalidateQueries({ queryKey: ["notifications", userId] });
  }

  if (data.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-muted-foreground">{t("d_no_notifs")}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" className="rounded-full" onClick={() => void markAll()}>
          {t("d_notif_mark_all")}
        </Button>
      </div>
      {data.map((n) => (
        <Card key={n.id} className={`flex flex-wrap items-start justify-between gap-3 ${n.is_read ? "opacity-70" : ""}`}>
          <div>
            <p className="font-semibold">{pick(n, "title", lang)}</p>
            {pick(n, "body", lang) ? <p className="mt-1 text-sm text-muted-foreground">{pick(n, "body", lang)}</p> : null}
            <p className="mt-2 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB")}</p>
          </div>
          {!n.is_read ? (
            <Button variant="ghost" size="sm" onClick={() => void markRead(n.id)}>
              <Check className="h-4 w-4" /> {t("d_mark_read")}
            </Button>
          ) : null}
        </Card>
      ))}
    </div>
  );
}

function SettingsTab() {
  const { t, lang, setLang } = useLang();
  const { theme, setTheme } = useTheme();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <h2 className="text-lg font-bold">{t("language")}</h2>
        <div className="mt-4 flex gap-2">
          <Button variant={lang === "ar" ? "default" : "outline"} onClick={() => setLang("ar")}>
            العربية
          </Button>
          <Button variant={lang === "en" ? "default" : "outline"} onClick={() => setLang("en")}>
            English
          </Button>
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">{t("theme")}</h2>
        <div className="mt-4 flex gap-2">
          <Button variant={theme === "light" ? "default" : "outline"} onClick={() => setTheme("light")}>
            <Sun className="h-4 w-4" /> {t("light")}
          </Button>
          <Button variant={theme === "dark" ? "default" : "outline"} onClick={() => setTheme("dark")}>
            <Moon className="h-4 w-4" /> {t("dark")}
          </Button>
        </div>
      </Card>
      <Card className="md:col-span-2">
        <h2 className="text-lg font-bold">{t("d_settings")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("d_change_password")}</p>
        <Button asChild className="mt-4 rounded-full">
          <Link to="/reset-password">
            <KeyRound className="h-4 w-4" /> {t("d_change_password")}
          </Link>
        </Button>
      </Card>
      <Card className="md:col-span-2">
        <h2 className="text-lg font-bold">{t("about_location")}</h2>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 text-primary" /> {t("address")}: دسوق، شارع السينما، بجوار مدرسة المرشدي، كفر الشيخ
        </p>
      </Card>
    </div>
  );
}
