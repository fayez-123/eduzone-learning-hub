import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, Moon, Sun, Languages, LayoutDashboard, ShieldCheck, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useLang, type TKey } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";

export const NAV: { to: "/" | "/courses" | "/languages" | "/technology" | "/skills" | "/offers" | "/about" | "/contact"; k: TKey; short?: TKey }[] = [
  { to: "/", k: "nav_home" },
  { to: "/courses", k: "nav_courses" },
  { to: "/languages", k: "nav_languages" },
  { to: "/technology", k: "nav_tech", short: "nav_tech_short" },
  { to: "/skills", k: "nav_skills", short: "nav_skills_short" },
  { to: "/offers", k: "nav_offers" },
  { to: "/about", k: "nav_about" },
  { to: "/contact", k: "nav_contact" },
];

export function Toggles() {
  const { lang, setLang, t } = useLang();
  const { theme, toggle } = useTheme();
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")} aria-label={t("language")} className="gap-1">
        <Languages className="h-4 w-4" /> {lang === "ar" ? "EN" : "ع"}
      </Button>
      <Button variant="ghost" size="icon" onClick={toggle} aria-label={t("toggle_theme")}>
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>
    </div>
  );
}

export function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
}

export function Navbar() {
  const { t } = useLang();
  const { user, isAdmin } = useAuth();
  const signOut = useSignOut();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const linkCls = "rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/60 whitespace-nowrap";
  return (
    <header className={`sticky top-0 z-40 transition-all ${scrolled ? "glass shadow-soft border-x-0 border-t-0" : "bg-transparent border-b border-transparent"}`}>
      <div className="container mx-auto flex h-18 items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav className="hidden xl:flex items-center gap-0.5" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={linkCls} activeProps={{ className: "!text-primary bg-accent/60" }} activeOptions={{ exact: n.to === "/" }}>
              {t(n.short ?? n.k)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Toggles />
          <div className="hidden md:flex items-center gap-2 ms-2">
            {user ? (
              <>
                {isAdmin && <Button asChild variant="outline" size="sm"><Link to="/admin" search={{ s: "overview" }}><ShieldCheck className="h-4 w-4" />{t("nav_admin")}</Link></Button>}
                <Button asChild size="sm" className="bg-gradient-gold text-primary-foreground"><Link to="/dashboard" search={{ tab: "overview" }}><LayoutDashboard className="h-4 w-4" />{t("nav_dashboard")}</Link></Button>
                <Button variant="ghost" size="icon" onClick={signOut} aria-label={t("nav_logout")}><LogOut className="h-4 w-4" /></Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm"><Link to="/auth">{t("nav_login")}</Link></Button>
                <Button asChild size="sm" className="bg-gradient-gold text-primary-foreground shadow-elegant"><Link to="/auth" search={{ mode: "signup" }}>{t("nav_signup")}</Link></Button>
              </>
            )}
          </div>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label={t("menu")}><Menu className="h-5 w-5" /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 overflow-y-auto">
              <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
              <div className="mt-6 flex flex-col gap-1">
                {NAV.map((n) => (
                  <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium hover:bg-accent" activeProps={{ className: "text-primary bg-accent" }} activeOptions={{ exact: n.to === "/" }}>
                    {t(n.k)}
                  </Link>
                ))}
                <div className="my-3 h-px bg-border" />
                {user ? (
                  <>
                    {isAdmin && <Link to="/admin" search={{ s: "overview" }} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium hover:bg-accent">{t("nav_admin")}</Link>}
                    <Link to="/dashboard" search={{ tab: "overview" }} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium hover:bg-accent">{t("nav_dashboard")}</Link>
                    <button onClick={() => { setOpen(false); void signOut(); }} className="rounded-xl px-4 py-3 text-start font-medium hover:bg-accent">{t("nav_logout")}</button>
                  </>
                ) : (
                  <>
                    <Link to="/auth" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-medium hover:bg-accent">{t("nav_login")}</Link>
                    <Button asChild className="bg-gradient-gold text-primary-foreground"><Link to="/auth" search={{ mode: "signup" }} onClick={() => setOpen(false)}>{t("nav_signup")}</Link></Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
