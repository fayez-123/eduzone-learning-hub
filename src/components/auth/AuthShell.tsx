import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Logo } from "@/components/site/Logo";

/** Shared frame for the login / signup / password pages. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-hero">
      <div aria-hidden className="pointer-events-none absolute -top-32 start-[-10%] h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-[-20%] end-[-10%] h-80 w-80 rounded-full bg-chart-2/20 blur-3xl" />
      <div className="relative container mx-auto flex min-h-[calc(100vh-4.5rem)] items-center justify-center px-4 py-14">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-md">
          <div className="glass rounded-3xl border p-7 shadow-elegant md:p-9">
            <div className="flex justify-center">
              <Logo size={52} />
            </div>
            <h1 className="mt-6 text-center text-2xl font-extrabold">{title}</h1>
            {subtitle ? <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">{subtitle}</p> : null}
            <div className="mt-7">{children}</div>
          </div>
          {footer ? <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
        </motion.div>
      </div>
    </section>
  );
}
