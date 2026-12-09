import { useEffect, useRef } from "react";

/** Small gold sparks that follow the pointer. Purely decorative. */
export function CursorTrail() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let last = 0;
    const timers: number[] = [];

    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - last < 36) return;
      last = now;
      const dot = document.createElement("span");
      dot.className = "ez-spark";
      const size = 3 + Math.random() * 5;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      dot.style.setProperty("--dx", `${(Math.random() - 0.5) * 30}px`);
      dot.style.setProperty("--dy", `${(Math.random() - 0.5) * 30}px`);
      host.appendChild(dot);
      timers.push(window.setTimeout(() => dot.remove(), 820));
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] hidden overflow-hidden sm:block" />;
}
