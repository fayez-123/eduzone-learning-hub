import { useEffect, useRef } from "react";

const LOOK = 5;
const FALL_MS = 440;
const DOWN_MS = 330;
const RISE_MS = 400;
const FIX_MS = 760;
const FALL_ANGLE = 78;

type Phase = "walk" | "fall" | "down" | "rise" | "fix";

export function Mascot() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const pupilRef = useRef<SVGGElement | null>(null);
  const legLRef = useRef<SVGGElement | null>(null);
  const legRRef = useRef<SVGGElement | null>(null);
  const bodyRef = useRef<SVGGElement | null>(null);
  const capRef = useRef<SVGGElement | null>(null);
  const armLRef = useRef<SVGGElement | null>(null);
  const armRRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const el = wrapRef.current;
    if (!el) return;

    const w = 68;
    let x = window.innerWidth - w - 16;
    let speed = 0;
    let phase = 0;
    let facing = 1;
    let pointerX: number | null = null;
    let pointerAt = 0;
    let wanderTo: number | null = null;
    let lastY = window.scrollY;
    let raf = 0;

    let step: Phase = "walk";
    let stepT = 0;
    let cooldown = 0;
    let last = performance.now();

    const onMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerAt = performance.now();
      wanderTo = null;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(d / 180, 1);
      pupilRef.current?.setAttribute(
        "transform",
        `translate(${((dx / d) * LOOK * k).toFixed(2)} ${((dy / d) * LOOK * k).toFixed(2)})`,
      );
    };

    const onScroll = () => {
      const sy = window.scrollY;
      const dy = sy - lastY;
      lastY = sy;
      if (Math.abs(dy) < 4) return;
      if (step === "walk" && cooldown <= 0) {
        step = "fall";
        stepT = 0;
        speed = 0;
      }
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(60, now - last);
      last = now;
      const maxX = window.innerWidth - w - 8;
      if (cooldown > 0) cooldown -= dt;

      if (step === "walk") {
        let target: number;
        if (pointerX !== null && now - pointerAt < 4000) {
          target = Math.max(8, Math.min(maxX, pointerX - w / 2));
        } else {
          if (wanderTo === null) {
            wanderTo = 8 + Math.random() * Math.max(1, maxX - 8);
          }
          target = wanderTo;
        }
        const dx = target - x;
        const desired = Math.max(-2.6, Math.min(2.6, dx * 0.05));
        speed += (desired - speed) * 0.1;
        if (Math.abs(speed) < 0.02) speed = 0;
        x += speed;
        if (Math.abs(speed) > 0.08) facing = speed > 0 ? 1 : -1;
        phase += Math.abs(speed) * 0.42;
      } else {
        speed = 0;
        stepT += dt;
      }

      let angle = 0;
      let bob = 0;
      let capRot = 0;
      let squash = 1;
      let armL = 0;
      let armR = 0;
      let swing: number;

      if (step === "walk") {
        const moving = Math.abs(speed) > 0.08;
        swing = moving ? Math.sin(phase) * 17 : Math.sin(now / 900) * 2;
        bob = moving ? -Math.abs(Math.sin(phase)) * 3 : Math.sin(now / 800) * 1.4;
      } else if (step === "fall") {
        const p = Math.min(1, stepT / FALL_MS);
        angle = FALL_ANGLE * (1 - Math.pow(1 - p, 3));
        swing = 16 * Math.sin(stepT / 38) * (1 - p);
        if (p >= 1) {
          step = "down";
          stepT = 0;
        }
      } else if (step === "down") {
        const decay = Math.max(0, 1 - stepT / DOWN_MS);
        angle = FALL_ANGLE + Math.sin(stepT / 62) * 2.4 * decay;
        swing = 0;
        if (stepT >= DOWN_MS) {
          step = "rise";
          stepT = 0;
        }
      } else if (step === "rise") {
        const p = Math.min(1, stepT / RISE_MS);
        angle = FALL_ANGLE * Math.pow(1 - p, 2);
        swing = -10 * Math.sin(p * Math.PI);
        if (p >= 1) {
          step = "fix";
          stepT = 0;
        }
      } else {
        const p = Math.min(1, stepT / FIX_MS);
        const tug = Math.sin(p * Math.PI * 4) * (1 - p);
        capRot = tug * 24;
        squash = 1 - Math.abs(tug) * 0.07;
        bob = Math.sin(p * Math.PI * 3) * (1 - p) * 1.8;
        armL = -Math.abs(tug) * 26;
        armR = Math.abs(tug) * 26;
        swing = 0;
        if (p >= 1) {
          step = "walk";
          stepT = 0;
          cooldown = 1300;
        }
      }

      if (legLRef.current) legLRef.current.style.transform = `rotate(${swing.toFixed(1)}deg)`;
      if (legRRef.current) legRRef.current.style.transform = `rotate(${(-swing).toFixed(1)}deg)`;
      if (bodyRef.current) {
        bodyRef.current.style.transform =
          `translate(80 120) scale(${(2 - squash).toFixed(3)} ${squash.toFixed(3)}) translate(-80 -120) translateY(${bob.toFixed(2)})`;
      }
      if (armLRef.current) armLRef.current.style.transform = `rotate(${armL.toFixed(1)}deg)`;
      if (armRRef.current) armRRef.current.style.transform = `rotate(${armR.toFixed(1)}deg)`;
      if (capRef.current) capRef.current.setAttribute("transform", `rotate(${(-6 + capRot).toFixed(1)} 80 18)`);
      if (tiltRef.current) {
        tiltRef.current.style.transform = `scaleX(${facing}) rotate(${angle.toFixed(1)}deg)`;
      }

      el.style.transform = `translate(${x.toFixed(1)}px, ${(window.innerHeight - 78).toFixed(1)}px)`;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-50 hidden select-none sm:block"
      style={{ width: 68, height: 74, willChange: "transform" }}
    >
      <style>{`
        @keyframes ez-blink { 0%,93%,100% { transform: scaleY(0) } 95.5%,97% { transform: scaleY(1) } }
        .ez-eyelids { transform-box: fill-box; transform-origin: center; transform: scaleY(0); animation: ez-blink 4.8s ease-in-out infinite; }
        .ez-leg { transform-box: fill-box; transform-origin: 50% 2%; }
        .ez-arm { transform-box: fill-box; transform-origin: 100% 10%; }
        .ez-arm-r { transform-box: fill-box; transform-origin: 0% 10%; }
      `}</style>
      <div ref={tiltRef} style={{ transformOrigin: "50% 88%", willChange: "transform" }}>
        <svg viewBox="0 0 160 176" width="68" height="74" style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id="ez-cvr" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4CC3F0" />
              <stop offset="0.55" stopColor="#2FA8DF" />
              <stop offset="1" stopColor="#1C86B8" />
            </linearGradient>
            <linearGradient id="ez-pg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFFDF4" />
              <stop offset="1" stopColor="#E8D9B8" />
            </linearGradient>
            <filter id="ez-sh" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#000" floodOpacity="0.35" />
            </filter>
          </defs>
          <ellipse cx="80" cy="168" rx="36" ry="4.5" fill="#000" opacity="0.22" />
          <g ref={legLRef} className="ez-leg">
            <rect x="64" y="114" width="14" height="28" rx="7" fill="#F0D2A6" stroke="#C08F58" strokeWidth="2" />
            <path d="M50 138h34a11 11 0 0 1 11 11H50a5.5 5.5 0 0 1 0-11z" fill="#E8332A" stroke="#A81F18" strokeWidth="2" />
            <path d="M52 149h30" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <g ref={legRRef} className="ez-leg">
            <rect x="84" y="114" width="14" height="28" rx="7" fill="#F0D2A6" stroke="#C08F58" strokeWidth="2" />
            <path d="M84 138h34a5.5 5.5 0 0 1 0 11H84a11 11 0 0 1 0-11z" fill="#E8332A" stroke="#A81F18" strokeWidth="2" />
            <path d="M88 149h28" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <g ref={bodyRef} filter="url(#ez-sh)">
            <g ref={armLRef} className="ez-arm">
              <path d="M30 76c-10 7-14 18-12 27" stroke="#F0D2A6" strokeWidth="10" strokeLinecap="round" fill="none" />
              <circle cx="18" cy="105" r="7" fill="#F0D2A6" stroke="#C08F58" strokeWidth="2" />
            </g>
            <g ref={armRRef} className="ez-arm-r">
              <path d="M130 74c9 5 14 12 16 20" stroke="#F0D2A6" strokeWidth="10" strokeLinecap="round" fill="none" />
              <path d="M146 92l12-42" stroke="#8A5B12" strokeWidth="4" strokeLinecap="round" />
              <circle cx="147" cy="94" r="7" fill="#F0D2A6" stroke="#C08F58" strokeWidth="2" />
            </g>
            <rect x="28" y="28" width="104" height="88" rx="13" fill="url(#ez-cvr)" stroke="#166F99" strokeWidth="3" />
            <rect x="28" y="28" width="18" height="88" rx="9" fill="#1C86B8" opacity="0.55" />
            <path d="M34 42h6M34 52h6M34 62h6M34 72h6M34 82h6M34 92h6" stroke="#8FD8F5" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
            <rect x="44" y="102" width="88" height="14" rx="5" fill="url(#ez-pg)" stroke="#CDB78C" strokeWidth="2" />
            <path d="M52 107h72M52 112h58" stroke="#CDB78C" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M50 28v20l-9-7-9 7V28z" fill="#E8332A" stroke="#A81F18" strokeWidth="1.6" />
            <circle cx="62" cy="64" r="19" fill="#fff" stroke="#101A2B" strokeWidth="4.5" />
            <circle cx="100" cy="64" r="19" fill="#fff" stroke="#101A2B" strokeWidth="4.5" />
            <path d="M80 62h2" stroke="#101A2B" strokeWidth="4.5" />
            <path d="M43 60l-9-4M119 60l9-4" stroke="#101A2B" strokeWidth="3.8" strokeLinecap="round" />
            <g className="ez-eyelids">
              <ellipse cx="62" cy="64" rx="20" ry="20" fill="#2FA8DF" />
              <ellipse cx="100" cy="64" rx="20" ry="20" fill="#2FA8DF" />
            </g>
            <g ref={pupilRef}>
              <circle cx="62" cy="65" r="8.2" fill="#101A2B" />
              <circle cx="100" cy="65" r="8.2" fill="#101A2B" />
              <circle cx="64.6" cy="62" r="2.8" fill="#fff" />
              <circle cx="102.6" cy="62" r="2.8" fill="#fff" />
            </g>
            <path d="M50 41c5-4 11-5 16-3M92 38c5-2 11-1 16 3" stroke="#101A2B" strokeWidth="3.6" strokeLinecap="round" fill="none" />
            <path d="M66 90c3 12 25 12 28 0z" fill="#7D1C2B" />
            <path d="M66 90c3 4 25 4 28 0" fill="#fff" />
            <ellipse cx="80" cy="98" rx="6" ry="4" fill="#E8574E" opacity="0.95" />
            <circle cx="44" cy="82" r="4.4" fill="#F49BA2" opacity="0.55" />
            <circle cx="116" cy="82" r="4.4" fill="#F49BA2" opacity="0.55" />
            <g ref={capRef} transform="rotate(-6 80 18)">
              <path d="M80 0l46 17-46 17-46-17z" fill="#16233B" stroke="#0A1220" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M56 14v11c0 6 11 10 24 10s24-4 24-10V14" fill="#1E2E4A" />
              <path d="M126 17v26c0 5-4 9-9 10" stroke="#E9B949" strokeWidth="3" fill="none" />
              <circle cx="116" cy="55" r="5" fill="#E9B949" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
