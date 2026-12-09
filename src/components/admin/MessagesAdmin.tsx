import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, MailOpen, MessageCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect } from "@/components/site/fields";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useLang, type TKey } from "@/lib/i18n";
import { waLink } from "@/lib/contact";
import { AdminSection, ConfirmDelete, EmptyState } from "./parts";

type Message = Database["public"]["Tables"]["contact_messages"]["Row"];

const TYPES: { value: string; key: TKey }[] = [
  { value: "info", key: "inq_info" },
  { value: "registration", key: "inq_reg" },
  { value: "pricing", key: "inq_price" },
  { value: "support", key: "inq_tech" },
  { value: "general", key: "inq_general" },
];

export function MessagesAdmin() {
  const { t, lang } = useLang();
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return rows as Message[];
    },
  });
  const [q, setQ] = useState("");
  const [read, setRead] = useState("");
  const [type, setType] = useState("");
  const [detail, setDetail] = useState<Message | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return data.filter((m) => {
      if (term && !`${m.full_name} ${m.phone} ${m.email ?? ""} ${m.message}`.toLowerCase().includes(term)) return false;
      if (read === "unread" && m.is_read) return false;
      if (read === "read" && !m.is_read) return false;
      if (type && m.inquiry_type !== type) return false;
      return true;
    });
  }, [data, q, read, type]);

  function openDetail(m: Message) {
    setDetail(m);
    setNotes(m.admin_notes ?? "");
  }

  async function setReadState(m: Message, value: boolean) {
    const { error } = await supabase.from("contact_messages").update({ is_read: value }).eq("id", m.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setDetail((d) => (d && d.id === m.id ? { ...d, is_read: value } : d));
    await qc.invalidateQueries({ queryKey: ["admin-messages"] });
  }

  async function saveNotes() {
    if (!detail) return;
    setBusy(true);
    const { error } = await supabase.from("contact_messages").update({ admin_notes: notes.trim() || null }).eq("id", detail.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setDetail(null);
    await qc.invalidateQueries({ queryKey: ["admin-messages"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("a_saved_ok"));
    setDetail(null);
    await qc.invalidateQueries({ queryKey: ["admin-messages"] });
  }

  const typeLabel = (value: string) => {
    const found = TYPES.find((x) => x.value === value);
    return found ? t(found.key) : value;
  };

  return (
    <AdminSection title={t("a_messages")}>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("a_search_messages")} className="ps-9" />
        </div>
        <NativeSelect value={read} onChange={(e) => setRead(e.target.value)}>
          <option value="">{t("all")}</option>
          <option value="unread">{t("a_unread")}</option>
          <option value="read">{t("a_mark_read")}</option>
        </NativeSelect>
        <NativeSelect value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">{t("a_all_types")}</option>
          {TYPES.map((x) => (
            <option key={x.value} value={x.value}>
              {t(x.key)}
            </option>
          ))}
        </NativeSelect>
      </div>

      {isLoading ? (
        <EmptyState text="…" />
      ) : list.length === 0 ? (
        <EmptyState text={t("a_no_results")} />
      ) : (
        <div className="space-y-3">
          {list.map((m) => (
            <article key={m.id} className={`rounded-2xl border bg-card p-5 shadow-soft ${m.is_read ? "" : "border-primary/40"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {m.full_name}
                    {!m.is_read ? <span className="ms-2 inline-block h-2 w-2 rounded-full bg-primary align-middle" /> : null}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                    {m.phone}
                    {m.email ? ` · ${m.email}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{typeLabel(m.inquiry_type)}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(m.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</span>
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{m.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => openDetail(m)}>
                  {t("a_view")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void setReadState(m, !m.is_read)}>
                  {m.is_read ? <Mail className="h-4 w-4" /> : <MailOpen className="h-4 w-4" />}
                  {m.is_read ? t("a_mark_unread") : t("a_mark_read")}
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <a href={waLink(m.phone, t("wa_prefill"))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" /> {t("a_reply_wa")}
                  </a>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={!!detail} onOpenChange={(open) => (open ? null : setDetail(null))}>
        <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detail?.full_name}</DialogTitle>
          </DialogHeader>
          {detail ? (
            <div className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {[
                  [t("phone"), detail.phone],
                  [t("email"), detail.email ?? "—"],
                  [t("type"), typeLabel(detail.inquiry_type)],
                  [t("course"), detail.course ?? "—"],
                  [t("date"), new Date(detail.created_at).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB")],
                  [t("status"), detail.is_read ? t("a_mark_read") : t("a_unread")],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="font-medium break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed whitespace-pre-line">{detail.message}</div>
              <Field label={t("a_admin_notes")}>
                <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
              <DialogFooter className="flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={waLink(detail.phone, t("wa_prefill"))} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" /> {t("a_reply_wa")}
                  </a>
                </Button>
                <ConfirmDelete onConfirm={() => void remove(detail.id)} />
                <Button variant="outline" onClick={() => setDetail(null)}>
                  {t("close")}
                </Button>
                <Button onClick={() => void saveNotes()} disabled={busy} className="bg-gradient-gold text-primary-foreground hover:opacity-90">
                  {t("save")}
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AdminSection>
  );
}
