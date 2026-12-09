import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { completePasswordChange } from "@/lib/account";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "تعيين كلمة مرور جديدة | EduZone Academy" },
      { name: "description", content: "اختر كلمة مرور جديدة لحسابك في EduZone Academy." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { t } = useLang();
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [forced, setForced] = useState(false);

  useEffect(() => {
    if (!user) return;
    void supabase
      .from("profiles")
      .select("must_change_password")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setForced(!!data?.must_change_password));
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError(t("err_password_short"));
    if (password !== confirm) return setError(t("err_password_mismatch"));
    setError("");
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setBusy(false);
      setError(updateError.message);
      return;
    }
    if (user) await completePasswordChange(user.id);
    setBusy(false);
    toast.success(t("password_saved"));
    void navigate({ to: isAdmin ? "/admin" : "/dashboard", replace: true });
  }

  if (loading) {
    return (
      <AuthShell title={t("reset_title")}>
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      </AuthShell>
    );
  }

  if (!user) {
    return (
      <AuthShell
        title={t("reset_title")}
        footer={
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {t("back_login")}
          </Link>
        }
      >
        <div className="py-6 text-center">
          <ShieldAlert className="mx-auto h-14 w-14 text-destructive" />
          <p className="mt-4 text-sm text-muted-foreground">{t("reset_invalid")}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/forgot-password">{t("request_new_link")}</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("reset_title")} subtitle={forced ? t("forced_password_note") : t("auth_sub")}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("f_new_password")} required>
          <PasswordInput dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{t("password_rule")}</p>
        <Field label={t("f_confirm_password")} required>
          <PasswordInput dir="ltr" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full bg-gradient-gold text-primary-foreground hover:opacity-90">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("save_password")}
            </>
          ) : (
            t("save_password")
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
