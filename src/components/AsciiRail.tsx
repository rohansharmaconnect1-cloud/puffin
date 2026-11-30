"use client";
import { useEffect, useRef } from "react";

// One line of faint dots with a small blue pulse of ASCII travelling along it,
// standing in for "money moving" between the three steps.
const RAMP = ".:-=+*#";
const PULSE = 9; // half-width of the pulse, in characters
const CYCLE = 3200; // ms per pass

export function AsciiRail() {
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLSpanElement>(null);
  const pulse = useRef<HTMLSpanElement>(null);
  const after = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !before.current || !pulse.current || !after.current) return;
    const [b, p, a] = [before.current, pulse.current, after.current];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Measure one character so the line exactly fills the width.
    const probe = document.createElement("span");
    probe.textContent = "..........";
    probe.style.visibility = "hidden";
    el.appendChild(probe);
    const charW = probe.getBoundingClientRect().width / 10 || 6.6;
    el.removeChild(probe);

    let cols = 0;
    const measure = () => (cols = Math.max(10, Math.floor(el.clientWidth / charW)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    let visible = false;
    let frame = 0;
    const draw = (now: number) => {
      // Ease in and out across each pass so the pulse glides rather than ticks.
      const t = (now % CYCLE) / CYCLE;
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const center = Math.round(-PULSE + eased * (cols + PULSE * 2));
      const start = Math.max(0, center - PULSE);
      const end = Math.min(cols, center + PULSE + 1);
      let mid = "";
      for (let i = start; i < end; i++) {
        const v = Math.exp(-((i - center) ** 2) / (2 * (PULSE / 2.4) ** 2));
        mid += RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))];
      }
      b.textContent = ".".repeat(start);
      p.textContent = mid;
      a.textContent = ".".repeat(Math.max(0, cols - Math.max(start, end)));
      frame = visible ? requestAnimationFrame(draw) : 0;
    };

    if (still) {
      b.textContent = ".".repeat(cols);
      return () => ro.disconnect();
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={box}
      aria-hidden
      className="font-mono text-[11px] leading-[14px] whitespace-pre overflow-hidden select-none text-[#d3d6de]"
    >
      <span ref={before} />
      <span ref={pulse} className="text-puffin" />
      <span ref={after} />
    </div>
  );
}
