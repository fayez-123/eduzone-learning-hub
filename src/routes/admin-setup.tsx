import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Database, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/site/fields";
import { AuthShell } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/ui/password-input";
import { bootstrapAdmin } from "@/lib/admin-setup.functions";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/admin-setup")({
  head: () => ({
    meta: [
      { title: "إعداد الأكاديمية | EduZone Academy" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSetupPage,
});

type MigrationState = { state: "idle" | "busy" | "done" | "error"; message: string };

function AdminSetupPage() {
  const { t } = useLang();
  const [migration, setMigration] = useState<MigrationState>({ state: "idle", message: "" });
  const [form, setForm] = useState({ username: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);

  async function runMigration() {
    setMigration({ state: "busy", message: "" });
    try {
      const response = await fetch("/api/setup/migrate", { method: "POST" });
      const body = (await response.json()) as { ok?: boolean; code?: string; error?: string; statements?: number; connection_env?: string };
      const via = body.connection_env ? ` (${t("setup_migrate_env")}: ${body.connection_env})` : "";
      if (body.ok && body.code === "applied") {
        setMigration({ state: "done", message: `${t("setup_migrate_ok")} (${body.statements ?? 0})${via}` });
      } else if (body.ok) {
        setMigration({ state: "done", message: `${t("setup_migrate_already")}${via}` });
      } else if (body.code === "admin_exists") {
        setMigration({ state: "error", message: t("setup_migrate_locked") });
      } else if (body.code === "missing_env") {
        setMigration({ state: "error", message: t("setup_migrate_missing_env") });
      } else {
        setMigration({ state: "error", message: body.error ?? t("err_generic") });
      }
    } catch (cause) {
      setMigration({ state: "error", message: cause instanceof Error ? cause.message : t("err_generic") });
    }
  }

  async function createAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[A-Za-z0-9._-]{2,40}$/.test(form.username.trim())) return setError(t("setup_username_hint"));
    if (form.password.length < 8) return setError(t("err_password_short"));
    if (form.password !== form.confirm) return setError(t("err_password_mismatch"));
    setBusy(true);
    const result = await bootstrapAdmin({ data: { username: form.username.trim(), password: form.password } });
    setBusy(false);
    if (!result.ok) {
      setError(result.error === "admin exists" ? t("setup_exists") : (result.error ?? t("err_generic")));
      return;
    }
    setCreated(true);
  }

  if (created) {
    return (
      <AuthShell title={t("setup_done")} footer={<Link to="/login" className="font-semibold text-primary hover:underline">{t("back_login")}</Link>}>
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
          <p className="mt-4 text-sm text-muted-foreground">{t("forced_password_note")}</p>
          <Button asChild className="mt-6 w-full bg-gradient-gold text-primary-foreground hover:opacity-90">
            <Link to="/login">{t("login")}</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <section className="bg-hero">
      <div className="container mx-auto max-w-2xl px-4 py-14">
        <h1 className="text-3xl font-extrabold">{t("setup_title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("setup_desc")}</p>

        <div className="mt-8 rounded-3xl border bg-card p-6 shadow-soft">
          <h2 className="flex items-center gap-2 font-bold">
            <Database className="h-5 w-5 text-primary" /> {t("setup_step1")}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{t("setup_migrate_desc")}</p>
          <Button
            onClick={() => void runMigration()}
            disabled={migration.state === "busy" || migration.state === "done"}
            className="mt-4 bg-gradient-gold text-primary-foreground hover:opacity-90"
          >
            {migration.state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />} {t("setup_migrate_btn")}
          </Button>
          {migration.message ? (
            <p className={`mt-3 flex items-start gap-2 text-sm ${migration.state === "done" ? "text-success" : "text-destructive"}`}>
              {migration.state === "done" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
              <span className="break-words">{migration.message}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-6 rounded-3xl border bg-card p-6 shadow-soft">
          <h2 className="flex items-center gap-2 font-bold">
            <UserPlus className="h-5 w-5 text-primary" /> {t("setup_step2")}
          </h2>
          <form onSubmit={createAdmin} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
            <Field label={t("setup_username")} required className="sm:col-span-2">
              <Input dir="ltr" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} placeholder="nada" maxLength={40} />
            </Field>
            <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">{t("setup_username_hint")}</p>
            <Field label={t("f_password")} required>
              <PasswordInput dir="ltr" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} autoComplete="new-password" />
            </Field>
            <Field label={t("f_confirm_password")} required>
              <PasswordInput dir="ltr" value={form.confirm} onChange={(e) => setForm((p) => ({ ...p, confirm: e.target.value }))} autoComplete="new-password" />
            </Field>
            {error ? <p className="text-sm text-destructive sm:col-span-2">{error}</p> : null}
            <Button type="submit" disabled={busy} className="sm:col-span-2 bg-gradient-gold text-primary-foreground hover:opacity-90">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} {t("setup_submit")}
            </Button>
          </form>
          <p className="mt-4 text-xs text-muted-foreground">{t("setup_exists")}</p>
        </div>
      </div>
    </section>
  );
}
