"use client";
import { useEffect, useId, useRef } from "react";

// Puffin's mark, alive: the eye follows the pointer, the head leans toward it, it blinks now and
// then and hops on hover (CSS in globals.css, .pm). With reduced motion it stays still.
export function PuffinMark({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  const ref = useRef<SVGSVGElement>(null);
  const id = useId().replace(/[^\w-]/g, ""); // clip-path ids must be unique per mark on the page

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, d / 160); // looks fully aside once the pointer is 160px away
      el.style.setProperty("--ex", `${(dx / d) * 9 * reach}px`);
      el.style.setProperty("--ey", `${(dy / d) * 7 * reach}px`);
      el.style.setProperty("--tilt", `${Math.max(-1, Math.min(1, dx / 500)) * 8}deg`);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      raf ||= requestAnimationFrame(update);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg ref={ref} viewBox="35 37 214 214" aria-hidden className={`pm ${className}`} style={style}>
      <defs>
        <clipPath id={`${id}f`}>
          <circle cx="128" cy="128" r="118" />
        </clipPath>
        <clipPath id={`${id}b`}>
          <path d="M174 92C204 97 228 120 238 148C220 158 200 164 174 166Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}f)`}>
        <path fill="#0a0a0b" d="M54 256C40 180 48 112 76 76C102 44 156 42 178 86L178 170C198 192 208 224 210 256Z" />
        <path fill="#ffffff" d="M86 128C96 102 140 90 176 96L176 162C150 170 116 168 98 154C88 146 82 138 86 128Z" />
        <g className="pm-look">
          <circle className="pm-eye" fill="#0a0a0b" cx="146.5" cy="120" r="7.5" />
        </g>
      </g>
      <g clipPath={`url(#${id}b)`}>
        <circle fill="#426de4" cx="100" cy="128" r="160" />
        <circle fill="none" stroke="#7d98ea" strokeWidth="4" cx="100" cy="128" r="122" />
        <circle fill="#7d98ea" cx="100" cy="128" r="104" />
        <circle fill="#c3cff2" cx="100" cy="128" r="88" />
      </g>
      <circle fill="#c3cff2" cx="178" cy="162" r="6.5" />
    </svg>
  );
}
