import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarCheck, Clock, Mail, MessageSquare, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { pick, useLang, type TKey } from "@/lib/i18n";
import type { Booking } from "@/lib/queries";
import { AdminSection, EmptyState, TableWrap, tdCls, thCls } from "./parts";

const STATUS_KEY: Record<Booking["status"], TKey> = {
  pending: "st_pending",
  confirmed: "st_confirmed",
  contacted: "st_contacted",
  enrolled: "st_enrolled",
  cancelled: "st_cancelled",
};

async function countOf(table: "profiles" | "courses" | "bookings"): Promise<number> {
  const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
  return count ?? 0;
}

export function Overview() {
  const { t, lang } = useLang();
  const { data: stats } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [students, courses, bookings, pending, enrolled, offers, unread] = await Promise.all([
        countOf("profiles"),
        countOf("courses"),
        countOf("bookings"),
        supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "pending").then((r) => r.count ?? 0),
        supabase.from("bookings").select("id", { count: "exact", head: true }).eq("status", "enrolled").then((r) => r.count ?? 0),
        supabase.from("offers").select("id", { count: "exact", head: true }).eq("is_active", true).then((r) => r.count ?? 0),
        supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_read", false).then((r) => r.count ?? 0),
      ]);
      return { students, courses, bookings, pending, enrolled, offers, unread };
    },
  });

  const { data: recent = [] } = useQuery({
    queryKey: ["admin-recent-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id,student_name,phone,status,created_at,courses(title_ar,title_en)")
        .order("created_at", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data as unknown as (Pick<Booking, "id" | "student_name" | "phone" | "status" | "created_at"> & {
        courses: { title_ar: string; title_en: string } | null;
      })[];
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["admin-recent-messages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_messages")
        .select("id,full_name,phone,inquiry_type,message,is_read,created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      if (error) throw error;
      return data;
    },
  });

  const cards: { label: TKey; value: number; Icon: typeof Users }[] = [
    { label: "a_total_students", value: stats?.students ?? 0, Icon: Users },
    { label: "a_total_courses", value: stats?.courses ?? 0, Icon: BookOpen },
    { label: "a_total_bookings", value: stats?.bookings ?? 0, Icon: CalendarCheck },
    { label: "a_pending", value: stats?.pending ?? 0, Icon: Clock },
    { label: "a_confirmed", value: stats?.enrolled ?? 0, Icon: CalendarCheck },
    { label: "a_active_offers", value: stats?.offers ?? 0, Icon: MessageSquare },
    { label: "a_unread_messages", value: stats?.unread ?? 0, Icon: Mail },
  ];

  return (
    <AdminSection title={t("a_overview")}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <Icon className="h-5 w-5 text-primary" />
              <span className="text-3xl font-extrabold">{value}</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{t(label)}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 font-bold">{t("a_recent")}</h3>
          {recent.length === 0 ? (
            <EmptyState text={t("a_no_data")} />
          ) : (
            <TableWrap>
              <table className="w-full min-w-[420px]">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className={thCls}>{t("name")}</th>
                    <th className={thCls}>{t("course")}</th>
                    <th className={thCls}>{t("status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((b) => (
                    <tr key={b.id} className="border-b last:border-0">
                      <td className={tdCls}>
                        <span className="font-semibold">{b.student_name}</span>
                        <span className="block text-xs text-muted-foreground" dir="ltr">
                          {b.phone}
                        </span>
                      </td>
                      <td className={tdCls}>{b.courses ? pick(b.courses, "title", lang) : "—"}</td>
                      <td className={tdCls}>
                        <Badge variant="outline">{t(STATUS_KEY[b.status])}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">{t("a_messages")}</h3>
            <Link to="/admin" search={{ s: "messages" }} className="text-sm text-primary hover:underline">
              {t("view_all")}
            </Link>
          </div>
          {messages.length === 0 ? (
            <EmptyState text={t("a_no_data")} />
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div key={m.id} className="rounded-2xl border bg-card p-4 shadow-soft">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold">{m.full_name}</p>
                    {!m.is_read ? <Badge className="bg-primary/15 text-primary" variant="outline">{t("a_unread")}</Badge> : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminSection>
  );
}
