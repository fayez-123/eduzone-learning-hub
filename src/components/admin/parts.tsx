import { useState, type ReactNode } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/site/fields";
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
import { useLang } from "@/lib/i18n";
import { uploadImage } from "@/lib/upload";

export function AdminSection({ title, desc, actions, children }: { title: string; desc?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{title}</h2>
          {desc ? <p className="mt-1 text-sm text-muted-foreground">{desc}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto rounded-2xl border bg-card shadow-soft">{children}</div>;
}

export function EmptyState({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{text}</p>;
}

export function ConfirmDelete({
  onConfirm,
  description,
  label,
}: {
  onConfirm: () => void;
  description?: string;
  label?: string;
}) {
  const { t } = useLang();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {label ? (
          <Button type="button" variant="ghost" className="text-destructive hover:text-destructive">
            <Trash2 className="h-4 w-4" /> {label}
          </Button>
        ) : (
          <Button variant="ghost" size="icon" aria-label={t("delete")}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("confirm_delete")}</AlertDialogTitle>
          <AlertDialogDescription>{description ?? t("confirm_delete_d")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{t("delete")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Image picker that uploads to the `media` bucket and stores the public URL. */
export function ImageField({ label, value, onChange, folder = "uploads" }: { label: string; value: string; onChange: (url: string) => void; folder?: string }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file, folder);
      onChange(url);
    } catch {
      toast.error(t("a_upload_failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Field label={label}>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <a href={value} target="_blank" rel="noopener noreferrer" className="shrink-0">
            <img src={value} alt="" className="h-16 w-16 rounded-xl border object-cover" />
          </a>
        ) : (
          <div className="h-16 w-16 shrink-0 rounded-xl border border-dashed" />
        )}
        <label className="cursor-pointer rounded-md border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent">
          {busy ? <Loader2 className="inline h-4 w-4 animate-spin" /> : t("a_upload")}
          <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} />
        </label>
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            {t("a_remove")}
          </Button>
        ) : null}
      </div>
    </Field>
  );
}

export const thCls = "px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-muted-foreground";
export const tdCls = "px-4 py-3 text-sm align-middle";
