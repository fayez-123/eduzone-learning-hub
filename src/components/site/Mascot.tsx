import { useEffect, useRef } from "react";

const LOOK = 5;
const ROPE_LEN = 150;
const LAND_MS = 200;
const RISE_MS = 320;
const FIX_MS = 700;
const TEETER_MS = 110;
const FALL_MS = 380;
const IMPACT_MS = 150;
const DOWN_MS = 280;
const FALL_ANGLE = 90;

type Mode =
  | "hang"
  | "drop"
  | "land"
  | "rise"
  | "fix"
  | "walk"
  | "teeter"
  | "fall"
  | "impact"
  | "down";

const NUMS = ["7", "3", "12", "9"];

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
  const browRef = useRef<SVGGElement | null>(null);
  const mouthRef = useRef<SVGGElement | null>(null);
  const scaredRef = useRef<SVGEllipseElement | null>(null);
  const sweatRef = useRef<SVGPathElement | null>(null);
  const ropeRef = useRef<SVGLineElement | null>(null);
  const knotRef = useRef<SVGCircleElement | null>(null);
  const numRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const el = wrapRef.current;
    if (!el) return;

    const w = 68;
    const h = 74;

    const readAnchor = () => {
      const a = document.querySelector<HTMLElement>("[data-mascot-anchor]");
      if (!a) return { x: window.innerWidth - 90, y: 70 };
      const r = a.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.bottom };
    };

    let anchor = readAnchor();
    const groundY = () => window.innerHeight - h - 4;
    const startHanging = anchor.y + ROPE_LEN < window.innerHeight - 120;

    let mode: Mode = startHanging ? "hang" : "walk";
    let t = 0;
    let x = startHanging ? anchor.x - w / 2 : window.innerWidth - w - 16;
    let y = startHanging ? anchor.y + ROPE_LEN : groundY();
    let vy = 0;
    let speed = 0;
    let phase = 0;
    let facing = 1;
    let angle = 0;
    let cooldown = 0;
    let hop = 0;
    let pointerX: number | null = null;
    let pointerAt = 0;
    let wanderTo: number | null = null;
    let lastY = window.scrollY;
    let raf = 0;
    let last = performance.now();
    let chase = false;
    let scared = 0;
    let firstWalk = false;

    const nums = NUMS.map((_, i) => ({
      x: window.innerWidth * (0.2 + i * 0.15),
      phase: Math.random() * 6,
      speed: 2 + Math.random() * 0.5,
    }));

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
      if (mode === "hang") {
        mode = "drop";
        t = 0;
        vy = 0;
        anchor = readAnchor();
        return;
      }
      if (mode === "walk" && cooldown <= 0) {
        mode = "teeter";
        t = 0;
        speed = 0;
      }
    };

    const onResize = () => {
      anchor = readAnchor();
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(60, now - last);
      last = now;
      t += dt;
      if (cooldown > 0) cooldown -= dt;

      const maxX = window.innerWidth - w - 8;
      const gY = groundY();

      let nearest = Infinity;
      let nearestX = 0;
      if (chase) {
        for (const n of nums) {
          const d = Math.abs(n.x - (x + w / 2));
          if (d < nearest) {
            nearest = d;
            nearestX = n.x;
          }
        }
      }
      const wantScared = chase && nearest < 200 ? 1 : 0;
      scared += (wantScared - scared) * 0.1;

      let bob = 0;
      let squash = 1;
      let armL = 0;
      let armR = 0;
      let capRot = 0;
      let swing = 0;

      if (mode === "hang") {
        const a = 0.14 * Math.sin(now / 720);
        const ax = anchor.x + Math.sin(a) * ROPE_LEN;
        const ay = anchor.y + Math.cos(a) * ROPE_LEN;
        x = ax - w / 2;
        y = ay;
        angle = (a * 180) / Math.PI;
        armL = -150;
        armR = 150;
        swing = 6 * Math.sin(now / 620);
        bob = 0;
      } else if (mode === "drop") {
        vy += 0.9 * (dt / 16.67);
        y += vy;
        angle = Math.min(26, vy * 2.2);
        armL = -120;
        armR = 120;
        swing = 14 * Math.sin(now / 55);
        if (y >= gY) {
          y = gY;
          mode = "land";
          t = 0;
          vy = 0;
        }
      } else if (mode === "land") {
        const p = Math.min(1, t / LAND_MS);
        const hit = Math.sin(p * Math.PI);
        squash = 1 - 0.16 * hit;
        angle = 26 * (1 - p);
        armL = -110 * (1 - p);
        armR = 110 * (1 - p);
        if (p >= 1) {
          mode = "rise";
          t = 0;
        }
      } else if (mode === "rise") {
        const p = Math.min(1, t / RISE_MS);
        angle = 0;
        armL = -40 * (1 - p);
        armR = 40 * (1 - p);
        if (p >= 1) {
          mode = "fix";
          t = 0;
        }
      } else if (mode === "fix") {
        const p = Math.min(1, t / FIX_MS);
        const tug = Math.sin(p * Math.PI * 4) * (1 - p);
        capRot = tug * 24;
        squash = 1 - Math.abs(tug) * 0.07;
        bob = Math.sin(p * Math.PI * 3) * (1 - p) * 1.8;
        armL = -Math.abs(tug) * 26;
        armR = Math.abs(tug) * 26;
        if (p >= 1) {
          mode = "walk";
          t = 0;
          cooldown = 900;
          if (!firstWalk) {
            firstWalk = true;
            window.setTimeout(() => {
              chase = true;
              nums.forEach((n, i) => {
                n.x = x + (i % 2 === 0 ? -1 : 1) * (60 + i * 30);
              });
            }, 900);
          }
        }
      } else if (mode === "teeter") {
        const p = Math.min(1, t / TEETER_MS);
        angle = -6 * Math.sin(p * Math.PI);
        armL = -34 * Math.sin(p * Math.PI);
        armR = 34 * Math.sin(p * Math.PI);
        if (p >= 1) {
          mode = "fall";
          t = 0;
        }
      } else if (mode === "fall") {
        const p = Math.min(1, t / FALL_MS);
        angle = -6 + (FALL_ANGLE + 6) * Math.pow(p, 2.1);
        armL = -78 * p;
        armR = 78 * p;
        swing = 20 * Math.sin(p * 11) * (1 - p);
        if (p >= 1) {
          mode = "impact";
          t = 0;
        }
      } else if (mode === "impact") {
        const p = Math.min(1, t / IMPACT_MS);
        const hit = Math.sin(p * Math.PI);
        angle = FALL_ANGLE - 7 * hit;
        squash = 1 - 0.11 * hit;
        armL = -78 + 20 * p;
        armR = 78 - 20 * p;
        swing = -8 * hit;
        if (p >= 1) {
          mode = "down";
          t = 0;
        }
      } else if (mode === "down") {
        const decay = Math.max(0, 1 - t / DOWN_MS);
        angle = FALL_ANGLE + Math.sin(t / 70) * 1.6 * decay;
        armL = -58;
        armR = 58;
        if (t >= DOWN_MS) {
          mode = "rise";
          t = 0;
        }
      } else {
        const fleeing = scared > 0.35;
        let target: number;
        if (fleeing) {
          const away = x + w / 2 < nearestX ? -1 : 1;
          target = away > 0 ? maxX - 34 : 34;
        } else if (pointerX !== null && now - pointerAt < 4000) {
          target = Math.max(8, Math.min(maxX, pointerX - w / 2));
        } else {
          if (wanderTo === null) wanderTo = 8 + Math.random() * Math.max(1, maxX - 8);
          target = wanderTo;
        }
        const dx = target - x;
        const top = fleeing ? 4.6 : 2.6;
        const desired = Math.max(-top, Math.min(top, dx * (fleeing ? 0.16 : 0.05)));
        speed += (desired - speed) * (fleeing ? 0.18 : 0.1);
        if (Math.abs(speed) < 0.02) speed = 0;
        x += speed;
        if (Math.abs(speed) > 0.08) facing = speed > 0 ? 1 : -1;
        phase += Math.abs(speed) * (fleeing ? 0.62 : 0.42);
        const moving = Math.abs(speed) > 0.08;
        swing = moving ? Math.sin(phase) * (fleeing ? 24 : 17) : Math.sin(now / 900) * 2;
        bob = moving ? -Math.abs(Math.sin(phase)) * 3 : Math.sin(now / 800) * 1.4;
        if (scared > 0.35) {
          const atEdge = x <= 10 || x >= maxX - 2;
          if (atEdge) hop = Math.abs(Math.sin(now / 110)) * 16 * scared;
          else hop *= 0.85;
          armL = -80 * scared;
          armR = 80 * scared;
        } else {
          hop *= 0.85;
        }
        y = gY - hop;
        x += (Math.random() - 0.5) * 1.1 * scared;
      }

      x = Math.max(4, Math.min(window.innerWidth - w - 4, x));

      if (legLRef.current) legLRef.current.style.transform = `rotate(${swing.toFixed(1)}deg)`;
      if (legRRef.current) legRRef.current.style.transform = `rotate(${(-swing).toFixed(1)}deg)`;
      if (bodyRef.current) {
        bodyRef.current.style.transform =
          `translate(80 120) scale(${(2 - squash).toFixed(3)} ${squash.toFixed(3)}) translate(-80 -120) translateY(${bob.toFixed(2)})`;
      }
      if (armLRef.current) armLRef.current.style.transform = `rotate(${armL.toFixed(1)}deg)`;
      if (armRRef.current) armRRef.current.style.transform = `rotate(${armR.toFixed(1)}deg)`;
      if (capRef.current) capRef.current.setAttribute("transform", `rotate(${(-6 + capRot).toFixed(1)} 80 18)`);
      if (browRef.current) browRef.current.setAttribute("transform", `translate(0 ${(-3.5 * scared).toFixed(2)})`);
      if (mouthRef.current) mouthRef.current.style.opacity = (1 - scared).toFixed(2);
      if (scaredRef.current) scaredRef.current.style.opacity = scared.toFixed(2);
      if (sweatRef.current) {
        sweatRef.current.style.opacity = scared.toFixed(2);
        sweatRef.current.setAttribute("transform", `translate(0 ${(Math.sin(now / 240) * 3).toFixed(1)})`);
      }
      if (pupilRef.current) {
        pupilRef.current.style.transformBox = "fill-box";
        pupilRef.current.style.transformOrigin = "center";
        pupilRef.current.style.scale = `${(1 + scared * 0.12).toFixed(3)}`;
      }

      if (tiltRef.current) {
        tiltRef.current.style.transformOrigin = mode === "hang" || mode === "drop" ? "50% 2%" : "50% 88%";
        tiltRef.current.style.transform = `scaleX(${facing}) rotate(${angle.toFixed(1)}deg)`;
      }

      if (ropeRef.current && knotRef.current) {
        const show = mode === "hang";
        ropeRef.current.style.opacity = show ? "1" : "0";
        knotRef.current.style.opacity = show ? "1" : "0";
        if (show) {
          const ax = anchor.x;
          const ay = anchor.y;
          ropeRef.current.setAttribute("x1", String(ax));
          ropeRef.current.setAttribute("y1", String(ay));
          ropeRef.current.setAttribute("x2", String(x + w / 2));
          ropeRef.current.setAttribute("y2", String(y + 2));
          knotRef.current.setAttribute("cx", String(ax));
          knotRef.current.setAttribute("cy", String(ay));
        }
      }

      const numY = window.innerHeight - 42;
      for (let i = 0; i < nums.length; i += 1) {
        const n = nums[i];
        if (!n) continue;
        const node = numRefs.current[i];
        if (!node) continue;
        if (!chase) {
          node.style.opacity = "0";
          continue;
        }
        const target = x + w / 2;
        const gap = 50 + i * 36;
        const dist = target - n.x;
        const absd = Math.abs(dist);
        const dir = Math.sign(dist) || 1;
        if (absd > gap) n.x += dir * Math.min(n.speed, (absd - gap) * 0.45 + 0.35);
        n.x = Math.max(10, Math.min(window.innerWidth - 40, n.x));
        n.phase += n.speed * 0.4;
        const bounce = Math.abs(Math.sin(n.phase)) * 7;
        node.style.opacity = "1";
        node.style.transform = `translate3d(${n.x.toFixed(1)}px, ${(numY - bounce - i * 2).toFixed(1)}px, 0) scaleX(${dir > 0 ? 1 : -1})`;
      }

      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 hidden h-full w-full sm:block"
      >
        <line
          ref={ropeRef}
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke="#C9A227"
          strokeWidth="2.6"
          strokeLinecap="round"
          style={{ opacity: 0, transition: "opacity 120ms linear" }}
        />
        <circle ref={knotRef} cx="0" cy="0" r="4.5" fill="#C9A227" style={{ opacity: 0 }} />
      </svg>

      {NUMS.map((n, i) => (
        <div
          key={n}
          ref={(node) => {
            numRefs.current[i] = node;
          }}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-40 hidden select-none sm:block"
          style={{ opacity: 0, willChange: "transform" }}
        >
          <div className="relative grid h-[34px] min-w-[34px] place-items-center rounded-[10px] bg-gradient-to-br from-[#F7B14A] to-[#D9622B] px-[5px] text-[15px] font-black text-[#2A1206] shadow-[0_5px_12px_rgba(0,0,0,0.5)] ring-1 ring-[#8A3A12]/70">
            <span className="absolute left-[6px] top-[5px] h-[3.5px] w-[3.5px] rounded-full bg-[#2A1206]" />
            <span className="absolute right-[6px] top-[5px] h-[3.5px] w-[3.5px] rounded-full bg-[#2A1206]" />
            <span className="mt-[7px] leading-none">{n}</span>
          </div>
        </div>
      ))}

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
          .ez-mouth { transition: opacity 140ms linear; }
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
              <g ref={browRef}>
                <path d="M50 41c5-4 11-5 16-3M92 38c5-2 11-1 16 3" stroke="#101A2B" strokeWidth="3.6" strokeLinecap="round" fill="none" />
              </g>
              <g ref={mouthRef} className="ez-mouth">
                <path d="M66 90c3 12 25 12 28 0z" fill="#7D1C2B" />
                <path d="M66 90c3 4 25 4 28 0" fill="#fff" />
                <ellipse cx="80" cy="98" rx="6" ry="4" fill="#E8574E" opacity="0.95" />
              </g>
              <ellipse ref={scaredRef} cx="80" cy="95" rx="8" ry="9.5" fill="#7D1C2B" style={{ opacity: 0 }} className="ez-mouth" />
              <circle cx="44" cy="82" r="4.4" fill="#F49BA2" opacity="0.55" />
              <circle cx="116" cy="82" r="4.4" fill="#F49BA2" opacity="0.55" />
              <path
                ref={sweatRef}
                d="M124 40c4.5 6.5 7 10 7 13.4a7 7 0 0 1-14 0c0-3.4 2.5-6.9 7-13.4z"
                fill="#9FE0F7"
                stroke="#3FA9D6"
                strokeWidth="1.6"
                style={{ opacity: 0 }}
              />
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
    </>
  );
}
