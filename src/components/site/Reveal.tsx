import { motion, type HTMLMotionProps } from "framer-motion";

export function Reveal({ delay = 0, y = 24, ...props }: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      {...props}
    />
  );
}

export function SectionTitle({ title, sub, center = true }: { title: string; sub?: string; center?: boolean }) {
  return (
    <Reveal className={center ? "text-center mx-auto max-w-2xl mb-12" : "mb-10"}>
      <h2 className="text-3xl md:text-4xl font-bold">{title}</h2>
      <div className={`mt-3 h-1 w-16 rounded-full bg-gradient-gold ${center ? "mx-auto" : ""}`} />
      {sub && <p className="mt-4 text-muted-foreground">{sub}</p>}
    </Reveal>
  );
}
