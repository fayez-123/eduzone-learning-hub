import { useEffect, useState } from "react";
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
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.75, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: center ? "center" : "left" }}
        className={`mt-3 h-1 w-16 rounded-full bg-gradient-gold ${center ? "mx-auto" : ""}`}
      />
      {sub && <p className="mt-4 text-muted-foreground">{sub}</p>}
    </Reveal>
  );
}

export function WordsReveal({
  text,
  className = "",
  wordClassName = "",
  delay = 0,
  stagger = 0.09,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  const [go, setGo] = useState(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (document.documentElement.dataset["splash"] === "done") {
      setGo(true);
      return;
    }
    let delay = 0;
    const start = () => {
      delay = window.setTimeout(() => setGo(true), 400);
    };
    window.addEventListener("ez:splash-done", start);
    const fallback = window.setTimeout(start, 4000);
    return () => {
      window.removeEventListener("ez:splash-done", start);
      window.clearTimeout(fallback);
      window.clearTimeout(delay);
    };
  }, []);

  return (
    <span className={className}>
      {words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          initial={{ opacity: 0, y: "0.45em", filter: "blur(7px)" }}
          animate={go ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: "0.45em", filter: "blur(7px)" }}
          transition={{ duration: 0.6, delay: delay + i * stagger, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-block ${wordClassName}`}
          style={{ willChange: "transform, opacity, filter" }}
        >
          {word}
          {i < words.length - 1 ? "\u00A0" : ""}
        </motion.span>
      ))}
    </span>
  );
}
