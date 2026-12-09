import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

export function Countdown({ end }: { end: string }) {
  const { lang } = useLang();
  const target = new Date(`${end}T23:59:59`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  if (now == null) return null;
  const diff = Math.max(0, target - now);
  const parts = [
    [Math.floor(diff / 86400000), lang === "ar" ? "يوم" : "d"],
    [Math.floor((diff / 3600000) % 24), lang === "ar" ? "ساعة" : "h"],
    [Math.floor((diff / 60000) % 60), lang === "ar" ? "دقيقة" : "m"],
    [Math.floor((diff / 1000) % 60), lang === "ar" ? "ثانية" : "s"],
  ] as const;
  return (
    <div className="mt-4 grid grid-cols-4 gap-2" aria-live="off">
      {parts.map(([v, l]) => (
        <div key={l} className="rounded-xl bg-muted py-2 text-center">
          <div className="text-lg font-extrabold tabular-nums text-primary">{String(v).padStart(2, "0")}</div>
          <div className="text-[10px] text-muted-foreground">{l}</div>
        </div>
      ))}
    </div>
  );
}
