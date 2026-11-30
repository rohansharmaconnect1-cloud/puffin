"use client";
import { useEffect, useRef } from "react";

// Faint ASCII artwork that shifts as you scroll past it. Each shape is a distance field
// rendered through a character ramp; scroll position drives its phase.
type Shape = "shield" | "loop" | "globe";

const RAMP = " .:-=+*#";
const COLS = 64;
const ROWS = 22;

function intensity(shape: Shape, x: number, y: number, t: number): number {
  // x, y in roughly [-1, 1]; characters are ~2x taller than wide, so stretch x.
  const X = x * 1.9;
  const Y = y;
  const r = Math.hypot(X, Y);
  const wave = 0.5 + 0.5 * Math.sin(x * 9 + y * 5 - t * 2.2);

  if (shape === "shield") {
    // Concentric rings pulsing outward from a solid core.
    const rings = 0.5 + 0.5 * Math.cos(r * 16 - t * 3);
    const fade = Math.max(0, 1 - r / 1.05);
    return fade * (0.35 + 0.65 * rings) * (0.75 + 0.25 * wave);
  }
  if (shape === "loop") {
    // Two arcs orbiting a center, like a refund arrow going round.
    const a = Math.atan2(Y, X) + t * 1.4;
    const band = Math.max(0, 1 - Math.abs(r - 0.62) * 7);
    const arc = 0.5 + 0.5 * Math.sin(a * 2);
    return band * (0.25 + 0.75 * arc);
  }
  // globe: a sphere with meridians and parallels drifting sideways.
  if (r > 0.92) return 0;
  const z = Math.sqrt(Math.max(0, 0.92 * 0.92 - X * X - Y * Y));
  const lon = Math.atan2(X, z) + t * 0.8;
  const lat = Math.asin(Math.max(-1, Math.min(1, Y / 0.92)));
  const lines = Math.max(
    Math.max(0, 1 - Math.abs(Math.sin(lon * 4)) * 6),
    Math.max(0, 1 - Math.abs(Math.sin(lat * 4)) * 6),
  );
  return 0.12 + 0.88 * lines * (0.4 + 0.6 * (z / 0.92));
}

function render(shape: Shape, t: number) {
  let out = "";
  for (let j = 0; j < ROWS; j++) {
    const y = (j / (ROWS - 1)) * 2 - 1;
    for (let i = 0; i < COLS; i++) {
      const x = (i / (COLS - 1)) * 2 - 1;
      const v = Math.max(0, Math.min(0.999, intensity(shape, x, y, t)));
      out += RAMP[Math.floor(v * RAMP.length)];
    }
    out += "\n";
  }
  return out;
}

export function AsciiField({ shape, className = "" }: { shape: Shape; className?: string }) {
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    let frame = 0;
    let target = 0; // where scroll says the art should be
    let shown = 0; // where it is now; eases toward target so fast scrolls stay smooth
    const progress = () => {
      const rect = el.getBoundingClientRect();
      // 0 when the panel enters from below, ~1 when it leaves at the top.
      return 1 - (rect.top + rect.height) / (window.innerHeight + rect.height);
    };
    const draw = (now: number) => {
      target = progress() * 11;
      shown += (target - shown) * 0.12;
      // A slow idle drift keeps it alive between scrolls; scroll pushes it much harder.
      el.textContent = render(shape, shown + (still ? 0 : now / 2600));
      frame = visible && !still ? requestAnimationFrame(draw) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    io.observe(el);
    shown = target = progress() * 11;
    el.textContent = render(shape, shown);
    const onScroll = () => {
      if (still && visible) el.textContent = render(shape, progress() * 11);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [shape]);

  return (
    <pre
      ref={ref}
      aria-hidden
      className={`pointer-events-none select-none ascii font-mono text-[11px] leading-[11px] ${className}`}
    />
  );
}
