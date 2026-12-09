import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import logo from "@/assets/eduzone-logo.jpg.asset.json";
import { useAuth } from "@/lib/auth";

const MIN_VISIBLE_MS = 800;

function BrandMark({ size, className }: { size: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        aria-hidden="true"
        style={{ width: size, height: size }}
        className={`grid place-items-center rounded-3xl bg-gradient-to-br from-primary to-primary/60 font-display text-2xl font-extrabold text-primary-foreground shadow-2xl ${className ?? ""}`}
      >
        EZ
      </span>
    );
  }
  return (
    <img
      src={logo.url}
      alt="EduZone Academy"
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`rounded-3xl object-cover shadow-2xl ${className ?? ""}`}
    />
  );
}
const MAX_VISIBLE_MS = 7000;

/** Full-screen brand splash shown while the app boots and the session loads. */
export function SplashScreen() {
  const { loading } = useAuth();
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const min = setTimeout(() => setMinElapsed(true), MIN_VISIBLE_MS);
    const max = setTimeout(() => setTimedOut(true), MAX_VISIBLE_MS);
    return () => {
      clearTimeout(min);
      clearTimeout(max);
    };
  }, []);

  useEffect(() => {
    if ((!loading && minElapsed) || timedOut) setVisible(false);
  }, [loading, minElapsed, timedOut]);

  useEffect(() => {
    if (visible) return;
    document.documentElement.dataset["splash"] = "done";
    window.dispatchEvent(new Event("ez:splash-done"));
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          role="status"
          aria-live="polite"
          aria-busy="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5, ease: "easeInOut" } }}
          className="fixed inset-0 z-[120] grid place-items-center overflow-hidden bg-background"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,hsl(var(--primary)/0.18),transparent_60%)]" />

          <div className="relative flex flex-col items-center gap-6 px-6">
            <motion.div
              initial={{ scale: 0.82, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <span className="absolute -inset-4 rounded-[2rem] border border-primary/20" />
              <span className="absolute -inset-8 animate-pulse rounded-[2.5rem] bg-primary/10 blur-xl" />
              <BrandMark size={88} className="relative" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.5 }}
              className="text-center"
            >
              <p className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                EduZone <span className="text-primary">Academy</span>
              </p>
              <p className="mt-1 text-xs tracking-[0.3em] text-muted-foreground">EDUZONE ACADEMY</p>
            </motion.div>

            <div className="flex items-center gap-2">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2 w-2 rounded-full bg-primary"
                  animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.1, 0.85] }}
                  transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16, ease: "easeInOut" }}
                />
              ))}
            </div>

            <div className="h-[3px] w-40 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full w-1/3 rounded-full bg-primary"
                animate={{ x: ["-120%", "360%"] }}
                transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Lightweight fallback used while a route's data is loading. */
export function RoutePending() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6">
      <div className="flex flex-col items-center gap-4">
        <span className="animate-pulse">
          <BrandMark size={56} />
        </span>
        <div className="h-[3px] w-32 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full w-1/3 rounded-full bg-primary"
            animate={{ x: ["-120%", "360%"] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
      </div>
    </div>
  );
}
