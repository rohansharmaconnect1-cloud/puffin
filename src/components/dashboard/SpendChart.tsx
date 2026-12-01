"use client";
import { useMemo, useRef, useState } from "react";
import { usd } from "@/lib/format";

export type Point = { t: number; usd: number };

const DAY = 86_400_000;
const RANGES = [
  { key: "24H", label: "24H", ms: DAY, phrase: "in the last 24 hours" },
  { key: "1W", label: "1W", ms: 7 * DAY, phrase: "in the last week" },
  { key: "1M", label: "1M", ms: 30 * DAY, phrase: "in the last 30 days" },
  { key: "6M", label: "6M", ms: 182 * DAY, phrase: "in the last 6 months" },
  { key: "1Y", label: "1Y", ms: 365 * DAY, phrase: "in the last year" },
  { key: "ALL", label: "All", ms: 0, phrase: "in total" },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

// Rounded line through the points (monotone cubic, Fritsch–Carlson): curves smoothly but never
// overshoots, so a running total never appears to dip or rise past its real value.
function smoothPath(p: [number, number][]): string {
  const n = p.length;
  if (n < 2) return n ? `M${p[0][0]},${p[0][1]}` : "";
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = p[i + 1][0] - p[i][0];
    m[i] = dx[i] === 0 ? 0 : (p[i + 1][1] - p[i][1]) / dx[i];
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${f(p[i][0] + h)},${f(p[i][1] + h * t[i])} ${f(p[i + 1][0] - h)},${f(p[i + 1][1] - h * t[i + 1])} ${f(p[i + 1][0])},${f(p[i + 1][1])}`;
  }
  return d;
}

const W = 600;
const H = 180;
const PAD_TOP = 14;

// Running total of dollars sent across the chosen window: a single line that steps up with each
// payment. One series, so no legend; the headline names it.
export function SpendChart({ payments, now }: { payments: Point[]; now: number }) {
  const [range, setRange] = useState<RangeKey>("1M");
  const [hover, setHover] = useState<number | null>(null); // last point under the cursor
  const [active, setActive] = useState(false); // cursor is over the chart
  const box = useRef<HTMLDivElement>(null);
  const r = RANGES.find((x) => x.key === range)!;

  const data = useMemo(() => {
    const sorted = [...payments].sort((a, b) => a.t - b.t);
    const start = r.ms ? now - r.ms : Math.min(sorted[0]?.t ?? now - 30 * DAY, now - DAY);
    const inWin = sorted.filter((p) => p.t >= start && p.t <= now);
    const prevWin = r.ms ? sorted.filter((p) => p.t >= start - r.ms && p.t < start) : [];

    // Points: start at 0, rise to the new running total at each payment, carry flat to now.
    let run = 0;
    const pts = [{ t: start, v: 0, added: 0 }];
    for (const p of inWin) {
      run += p.usd;
      pts.push({ t: p.t, v: run, added: p.usd });
    }
    pts.push({ t: now, v: run, added: 0 });

    const max = Math.max(run, 1);
    const x = (t: number) => ((t - start) / (now - start)) * W;
    const y = (v: number) => H - (v / max) * (H - PAD_TOP);
    const line = smoothPath(pts.map((p) => [x(p.t), y(p.v)]));
    const area = `${line} L${W},${H} L0,${H} Z`;

    return {
      start,
      total: run,
      count: inWin.length,
      prevTotal: prevWin.reduce((s, p) => s + p.usd, 0),
      pts,
      line,
      area,
      x,
      y,
    };
  }, [payments, now, r.ms]);

  // Hover: snap to the latest step at or before the cursor's time.
  function onMove(e: React.PointerEvent) {
    const rect = box.current!.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const t = data.start + frac * (now - data.start);
    let idx = 0;
    data.pts.forEach((p, i) => {
      if (p.t <= t) idx = i;
    });
    setHover(idx);
    setActive(true);
  }

  const shortTime = (t: number) =>
    range === "24H"
      ? new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      : new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", ...(range === "1Y" || range === "ALL" ? { year: "numeric" } : {}) });

  const diff = data.total - data.prevTotal;
  const hp = hover !== null ? data.pts[hover] : null;
  const hx = hp ? (data.x(hp.t) / W) * 100 : 0;
  const hy = hp ? (data.y(hp.v) / H) * 100 : 0;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">Sent {r.phrase}</div>
          <div key={range} className="fade-in mt-2 text-[44px] leading-none font-medium tracking-[-0.045em] tabular-nums">{usd(data.total)}</div>
          <p className="mt-3 text-[14px] text-muted">
            {data.count} payment{data.count === 1 ? "" : "s"}
            {r.ms > 0 && data.prevTotal > 0 && ` · ${diff === 0 ? "same as the period before" : `${usd(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than the period before`}`}
          </p>
        </div>

        {/* Range switch: one highlight slides between the options */}
        <div className="relative grid grid-cols-6 p-1 rounded-full bg-soft text-[13px] font-medium" role="tablist" aria-label="Time range">
          <span
            aria-hidden
            className="absolute top-1 bottom-1 left-1 rounded-full bg-white shadow-[0_0_0_1px_var(--line),0_1px_2px_rgba(10,20,60,0.06)] transition-transform duration-500 ease-[var(--ease)]"
            style={{ width: "calc((100% - 8px) / 6)", transform: `translateX(${RANGES.findIndex((x) => x.key === range) * 100}%)` }}
          />
          {RANGES.map((x) => (
            <button
              key={x.key}
              role="tab"
              aria-selected={range === x.key}
              onClick={() => {
                setRange(x.key);
                setHover(null);
                setActive(false);
              }}
              className={`relative h-8 w-11 rounded-full transition-colors duration-300 ${range === x.key ? "text-ink" : "text-muted hover:text-ink"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div
        ref={box}
        className="relative mt-8 h-[180px] cursor-crosshair touch-none select-none"
        onPointerMove={onMove}
        onPointerLeave={() => setActive(false)}
        role="img"
        aria-label={`Running total sent ${r.phrase}: ${usd(data.total)} across ${data.count} payments`}
      >
        <svg key={range} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id="spend-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--puffin)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--puffin)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" y1={H} x2={W} y2={H} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
          <path d={data.area} fill="url(#spend-fill)" className="chart-area" />
          <path
            d={data.line}
            fill="none"
            stroke="var(--puffin)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            pathLength={1}
            className="chart-line"
          />
        </svg>

        {/* Crosshair, dot and tooltip in HTML so they stay round and crisp at any width */}
        {/* They stay mounted after the first hover: positions glide between points, and leaving
            the chart fades them out in place instead of snapping away. */}
        {hp && (
          <div className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${active ? "opacity-100" : "opacity-0"}`}>
            <span className="glide absolute top-0 bottom-0 w-px bg-[var(--line)]" style={{ left: `${hx}%` }} />
            <span
              className="glide absolute size-3 -ml-1.5 -mt-1.5 rounded-full bg-white border-2 border-puffin"
              style={{ left: `${hx}%`, top: `${hy}%` }}
            />
            <span
              className="glide absolute -translate-x-1/2 -translate-y-full -mt-3 whitespace-nowrap rounded-[10px] bg-ink text-white text-[12px] px-2.5 py-1.5 z-10 tabular-nums"
              style={{ left: `clamp(60px, ${hx}%, calc(100% - 60px))`, top: `${hy}%` }}
            >
              {usd(hp.v)}
              {hp.added > 0 && <span className="text-white/60"> · +{usd(hp.added)}</span>}
              <span className="text-white/60"> · {shortTime(hp.t)}</span>
            </span>
          </div>
        )}

        {data.count === 0 && (
          <div className="absolute inset-0 grid place-items-center text-[14px] text-muted pointer-events-none">
            No payments {r.phrase === "in total" ? "yet" : r.phrase}
          </div>
        )}
      </div>

      <div className="mt-2 flex justify-between text-[12px] text-muted tabular-nums">
        <span>{shortTime(data.start)}</span>
        <span>{range === "24H" ? "Now" : "Today"}</span>
      </div>
    </div>
  );
}
