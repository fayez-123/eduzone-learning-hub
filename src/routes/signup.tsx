import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLang } from "@/lib/i18n";
import { registerStudent } from "@/lib/signup.functions";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "إنشاء حساب | EduZone Academy" },
      { name: "description", content: "أنشئ حسابك في EduZone Academy لمتابعة حجوزاتك وكورساتك." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignupPage,
});

const PHONE = /^\+?[0-9\s-]{8,16}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignupPage() {
  const { t } = useLang();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!loading && user && !done) void navigate({ to: "/dashboard", replace: true });
  }, [loading, user, done, navigate]);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((p) => ({ ...p, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (form.full_name.trim().length < 3) next["full_name"] = t("err_short");
    if (!PHONE.test(form.phone.trim())) next["phone"] = t("err_phone");
    if (!EMAIL.test(form.email.trim())) next["email"] = t("err_email");
    if (form.password.length < 8) next["password"] = t("err_password_short");
    if (form.confirm !== form.password) next["confirm"] = t("err_password_mismatch");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
    };

    setBusy(true);
    let createdOnServer = false;
    try {
      const result = await registerStudent({ data: payload });
      if (result.ok) {
        createdOnServer = true;
      } else if (result.code === "email_taken") {
        setBusy(false);
        setErrors({ form: t("email_in_use") });
        return;
      } else if (result.code === "rate_limited") {
        setBusy(false);
        setErrors({ form: t("err_rate_limited") });
        return;
      } else if (result.code !== "unavailable") {
        setBusy(false);
        setErrors({ form: result.error || t("err_generic") });
        return;
      }
    } catch {
      // Server sign-up unreachable: fall back to the browser flow below.
    }

    if (createdOnServer) {
      const { data: signed, error: signInError } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password,
      });
      setBusy(false);
      if (signInError || !signed.user) {
        setErrors({ form: t("account_ready_login") });
        return;
      }
      void navigate({ to: "/dashboard", replace: true });
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: { full_name: payload.full_name, phone: payload.phone },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    setBusy(false);
    if (error) {
      const msg = error.message.toLowerCase();
      setErrors({ form: msg.includes("already") ? t("email_in_use") : msg.includes("password") ? t("weak_password") : t("err_generic") });
      return;
    }
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setErrors({ form: t("email_in_use") });
      return;
    }
    if (data.session) {
      void navigate({ to: "/dashboard", replace: true });
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <AuthShell title={t("auth_welcome")} subtitle={t("check_email")}>
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
          <p className="mt-4 text-sm text-muted-foreground">{t("auth_note")}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/login">{t("back_login")}</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("auth_signup_title")}
      subtitle={t("auth_sub")}
      footer={
        <>
          {t("have_account")}{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {t("login")}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t("f_name")} required error={errors["full_name"]}>
          <Input value={form.full_name} onChange={set("full_name")} maxLength={100} autoComplete="name" />
        </Field>
        <Field label={t("f_phone")} required error={errors["phone"]}>
          <Input dir="ltr" inputMode="tel" value={form.phone} onChange={set("phone")} maxLength={16} autoComplete="tel" />
        </Field>
        <Field label={t("email")} required error={errors["email"]}>
          <Input dir="ltr" type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        </Field>
        <Field label={t("f_password")} required error={errors["password"]}>
          <PasswordInput dir="ltr" value={form.password} onChange={set("password")} autoComplete="new-password" />
        </Field>
        <p className="-mt-2 text-xs text-muted-foreground">{t("password_rule")}</p>
        <Field label={t("f_confirm_password")} required error={errors["confirm"]}>
          <PasswordInput dir="ltr" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" />
        </Field>
        {errors["form"] ? <p className="text-sm text-destructive">{errors["form"]}</p> : null}
        <Button type="submit" size="lg" disabled={busy} className="w-full bg-gradient-gold text-primary-foreground hover:opacity-90">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {t("creating")}
            </>
          ) : (
            t("create_account")
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t("auth_note")}</p>
      </form>
    </AuthShell>
  );
}
