import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useLang } from "@/lib/i18n";
import { AdminSection, EmptyState, TableWrap, tdCls, thCls } from "./parts";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function StudentsAdmin() {
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return rows as Profile[];
    },
  });
  const { data: bookings = [] } = useQuery({
    queryKey: ["admin-bookings-light"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("bookings").select("user_id,status").limit(1000);
      if (error) throw error;
      return rows;
    },
  });

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (!b.user_id) continue;
      map.set(b.user_id, (map.get(b.user_id) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return data;
    return data.filter((p) => `${p.full_name ?? ""} ${p.phone ?? ""} ${p.email ?? ""}`.toLowerCase().includes(term));
  }, [data, q]);

  return (
    <AdminSection title={t("a_students")}>
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("a_search_students")} className="ps-9" />
      </div>

      {isLoading ? (
        <EmptyState text="…" />
      ) : list.length === 0 ? (
        <EmptyState text={t("a_no_results")} />
      ) : (
        <TableWrap>
          <table className="w-full min-w-[720px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th className={thCls}>{t("name")}</th>
                <th className={thCls}>{t("email")}</th>
                <th className={thCls}>{t("phone")}</th>
                <th className={thCls}>{t("f_gov")}</th>
                <th className={thCls}>{t("a_joined")}</th>
                <th className={thCls}>{t("a_bookings")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className={tdCls}>
                    <span className="font-semibold">{p.full_name ?? "—"}</span>
                    {p.must_change_password ? (
                      <Badge variant="outline" className="ms-2 text-xs">
                        {t("f_password")}
                      </Badge>
                    ) : null}
                  </td>
                  <td className={tdCls} dir="ltr">
                    {p.email ?? "—"}
                  </td>
                  <td className={tdCls} dir="ltr">
                    {p.phone ?? "—"}
                  </td>
                  <td className={tdCls}>{p.governorate ?? "—"}</td>
                  <td className={tdCls}>{new Date(p.created_at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB")}</td>
                  <td className={tdCls}>{counts.get(p.id) ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </AdminSection>
  );
}
