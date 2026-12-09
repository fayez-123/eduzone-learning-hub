import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "استعادة كلمة المرور | EduZone Academy" },
      { name: "description", content: "اطلب رابط لتعيين كلمة مرور جديدة لحسابك في EduZone Academy." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return setError(t("required"));
    setBusy(true);
    await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    // Always confirm, so the form can't be used to discover registered emails.
    setSent(true);
  }

  return (
    <AuthShell
      title={t("reset_title")}
      subtitle={t("reset_desc")}
      footer={
        <Link to="/login" className="font-semibold text-primary hover:underline">
          {t("back_login")}
        </Link>
      }
    >
      {sent ? (
        <div className="py-6 text-center">
          <MailCheck className="mx-auto h-14 w-14 text-success" />
          <p className="mt-4 text-sm text-muted-foreground">{t("reset_sent")}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/login">{t("back_login")}</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={t("email")} required error={error}>
            <Input dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" disabled={busy} className="w-full bg-gradient-gold text-primary-foreground hover:opacity-90">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {t("sending")}
              </>
            ) : (
              t("send_reset")
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
