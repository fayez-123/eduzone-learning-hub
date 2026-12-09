import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function PageHero({ title, desc, badge, children, variant = "default" }: { title: string; desc?: string; badge?: ReactNode; children?: ReactNode; variant?: "default" | "tech" }) {
  const tech = variant === "tech";
  return (
    <section className={`relative overflow-hidden ${tech ? "bg-ink text-ink-foreground" : "bg-hero"}`}>
      {tech && <div className="absolute inset-0 bg-grid opacity-60" />}
      <div className="relative container mx-auto px-4 py-20 md:py-28 text-center">
        {badge && <div className="mb-5 flex justify-center">{badge}</div>}
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="text-4xl md:text-6xl font-bold max-w-4xl mx-auto leading-tight">
          {title}
        </motion.h1>
        {desc && (
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className={`mt-5 max-w-2xl mx-auto text-lg ${tech ? "opacity-75" : "text-muted-foreground"}`}>
            {desc}
          </motion.p>
        )}
        {children}
      </div>
    </section>
  );
}
