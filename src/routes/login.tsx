import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | EduZone Academy" },
      { name: "description", content: "سجل دخولك في EduZone Academy لمتابعة حجوزاتك وكورساتك." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/dashboard", replace: true });
  }, [loading, user, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return setError(t("required"));
    if (!password) return setError(t("required"));
    setBusy(true);
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError || !data.user) {
      setBusy(false);
      setError(t("invalid_login"));
      return;
    }
    const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
    setBusy(false);
    const admin = !!roles?.some((r) => r.role === "admin");
    void navigate({ to: admin ? "/admin" : "/dashboard", replace: true });
  }

  return (
    <AuthShell
      title={t("auth_login_title")}
      subtitle={t("auth_sub")}
      footer={
        <>
          {t("no_account")}{" "}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            {t("signup")}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("email")} required>
          <Input dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t("f_password")} required>
          <PasswordInput dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full bg-gradient-gold text-primary-foreground hover:opacity-90">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("signing_in")}
            </>
          ) : (
            t("login")
          )}
        </Button>
        <div className="text-center">
          <Link to="/forgot-password" className="text-sm text-primary hover:underline">
            {t("forgot")}
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
