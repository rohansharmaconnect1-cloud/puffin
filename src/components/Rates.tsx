"use client";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { Flag } from "./Flag";

type Rate = { symbol: string; country: string; flag: string; iso: string; currency: string; rate: number | null };

// One hairline row per country: flag and name, currency, live status, and what $1 buys.
export function Rates() {
  const [rates, setRates] = useState<Rate[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/rates").then((r) => r.json()).then(setRates).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <ul className="border-b border-line">
      {(rates ?? Array.from({ length: 6 }, () => null)).map((r, i) => (
        <li key={r?.symbol ?? i} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_72px_128px_112px] items-center gap-x-6 py-5 border-t border-line">
          <span className="flex items-center gap-3 text-[18px] tracking-[-0.02em]">
            <Flag iso={r?.iso} size={24} />
            {r ? r.country : <span className="skeleton h-[14px] w-24" />}
          </span>
          <span className="hidden sm:block text-[15px] text-muted">{r?.currency}</span>
          <span className="hidden sm:flex items-center gap-1.5 text-[14px] text-muted">
            <span className={`size-1.5 rounded-full ${r?.rate ? "bg-[var(--live)]" : "bg-faint"}`} />
            {r ? (r.rate ? "Live" : "Paused for now") : "Loading"}
          </span>
          <span className="text-right text-[26px] leading-none font-medium tracking-[-0.03em] tabular-nums">
            {r?.rate ? (
              <AnimatedNumber value={r.rate.toLocaleString("en-US", { maximumFractionDigits: r.rate > 100 ? 0 : 2 })} />
            ) : r ? (
              <span className="text-faint">—</span>
            ) : (
              <span className="skeleton inline-block h-[20px] w-16" />
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
