"use client";
import { useState } from "react";
import { usd } from "@/lib/format";

export type Month = { label: string; total: number; count: number };

// Dollars sent per month, last six months. One series, so no legend: the card title names it.
// The current month is the brand blue; earlier months are a lighter step of the same hue.
export function MonthChart({ months }: { months: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...months.map((m) => m.total), 1);
  const last = months.length - 1;

  return (
    <div className="mt-8">
      <div className="relative h-[132px] flex items-end gap-3 border-b border-line">
        {months.map((m, i) => {
          const pct = m.total ? Math.max(3, (m.total / max) * 100) : 0;
          const active = hover === i;
          return (
            <button
              key={m.label}
              type="button"
              aria-label={`${m.label}: ${usd(m.total)}, ${m.count} payment${m.count === 1 ? "" : "s"}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="relative flex-1 h-full flex items-end justify-center outline-none"
            >
              {/* Tooltip */}
              {active && (
                <span
                  className="fade-in absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[10px] bg-ink text-white text-[12px] px-2.5 py-1.5 z-10"
                  style={{ bottom: `calc(${pct}% + 8px)` }}
                >
                  {usd(m.total)} · {m.count} payment{m.count === 1 ? "" : "s"}
                </span>
              )}
              <span
                className="bar-grow block w-full max-w-[44px] rounded-t-[4px] transition-colors duration-200"
                style={{
                  height: m.total ? `${pct}%` : "2px",
                  background: i === last ? "var(--puffin)" : active ? "#9fb0e6" : "#c9d1ee",
                  animationDelay: `${i * 60}ms`,
                }}
              />
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-3">
        {months.map((m, i) => (
          <span key={m.label} className={`flex-1 text-center text-[12px] ${i === last ? "text-ink font-medium" : "text-muted"}`}>
            {m.label}
          </span>
        ))}
      </div>
    </div>
  );
}
