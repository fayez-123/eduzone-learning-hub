import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { adminSignIn } from "@/lib/admin-auth.functions";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "دخول الإدارة | EduZone Academy" },
      { name: "description", content: "صفحة دخول إدارة أكاديمية EduZone." },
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
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    // Only the academy admin has a usable session on this site.
    if (!loading && user) void navigate({ to: "/admin", replace: true });
  }, [loading, user, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResent(false);
    setNeedsConfirm(false);
    if (!email.trim()) return setError(t("required"));
    if (!password) return setError(t("required"));
    setBusy(true);
    // The password is checked on the server and a session comes back only for an
    // admin account: nothing else ever gets a session in this browser.
    const result = await adminSignIn({ data: { email: email.trim(), password } });
    if (!result.ok) {
      setBusy(false);
      if (result.code === "not_confirmed") {
        setNeedsConfirm(true);
        setError(t("err_email_not_confirmed"));
        return;
      }
      if (result.code === "not_admin") return setError(t("admin_only"));
      if (result.code === "no_admin") return setError(t("admin_none"));
      if (result.code === "not_configured") return setError(t("admin_not_configured"));
      if (result.code === "rate_limited") return setError(t("err_rate_limited"));
      if (result.code === "unavailable") return setError(t("err_generic"));
      return setError(t("invalid_login"));
    }
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });
    setBusy(false);
    if (sessionError) return setError(t("err_generic"));
    void navigate({ to: "/admin", replace: true });
  }

  async function resendConfirmation() {
    setError("");
    setBusy(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    setBusy(false);
    if (resendError) {
      setError(resendError.message);
      return;
    }
    setResent(true);
  }

  return (
    <AuthShell
      title={t("auth_login_title")}
      subtitle={t("auth_sub")}
      footer={<span className="text-xs leading-relaxed">{t("admin_login_note")}</span>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("email")} required>
          <Input dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label={t("f_password")} required>
          <PasswordInput dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {needsConfirm ? (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3">
            <p className="text-xs leading-relaxed text-muted-foreground">{t("confirm_email_help")}</p>
            {resent ? (
              <p className="mt-2 text-xs font-semibold text-success">{t("confirm_sent")}</p>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => void resendConfirmation()} disabled={busy} className="mt-2 w-full">
                {t("resend_confirm")}
              </Button>
            )}
          </div>
        ) : null}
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
