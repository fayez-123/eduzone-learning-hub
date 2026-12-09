import { useState } from "react";
import { Link } from "@tanstack/react-router";
import logo from "@/assets/eduzone-logo.jpg.asset.json";

export function Logo({ size = 44, withText = true }: { size?: number; withText?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="EduZone Academy">
      {imageFailed ? (
        <span
          aria-hidden="true"
          className="grid place-items-center rounded-xl bg-gradient-gold font-display text-lg font-bold text-primary-foreground ring-1 ring-primary/40 shadow-soft"
          style={{ width: size, height: size }}
        >
          E
        </span>
      ) : (
        <img
          data-mascot-anchor="1"
          src={logo.url}
          alt="EduZone Academy"
          width={size}
          height={size}
          onError={() => setImageFailed(true)}
          className="rounded-xl ring-1 ring-primary/40 shadow-soft"
          style={{ width: size, height: size }}
        />
      )}
      {withText && (
        <span className="leading-none font-display">
          <span className="block text-lg font-bold text-gradient-gold" dir="ltr">EduZone</span>
          <span className="block text-[10px] tracking-[0.3em] text-muted-foreground" dir="ltr">ACADEMY</span>
        </span>
      )}
    </Link>
  );
}
