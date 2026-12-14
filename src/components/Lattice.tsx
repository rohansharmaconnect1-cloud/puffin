"use client";
import { useEffect, useRef } from "react";

const PITCH = 32; // distance between squares
const REACH = 150; // how far from the pointer squares react

// A quiet grid of small squares behind a blue or dark panel. Squares near the pointer brighten and grow.
// With reduced motion on, the grid is drawn once and stays still.
export function Lattice() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    let w = 0;
    let h = 0;
    let px = -1e4;
    let py = -1e4;
    let raf = 0;

    const draw = () => {
      raf = 0;
      ctx.clearRect(0, 0, w, h);
      for (let y = PITCH / 2; y < h; y += PITCH) {
        for (let x = PITCH / 2; x < w; x += PITCH) {
          const near = Math.max(0, 1 - Math.hypot(x - px, y - py) / REACH); // 1 under the pointer, 0 out of reach
          const s = 2 + 4 * near;
          ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.7 * near})`;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
    };
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      raf ||= requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize(); // the observer can fire late in a background tab; draw at the right size now
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.addEventListener("pointermove", move, { passive: true });
    }
    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full pointer-events-none" />;
}
