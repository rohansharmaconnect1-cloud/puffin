"use client";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { Flag } from "./Flag";

type Rate = { symbol: string; country: string; flag: string; iso: string; currency: string; rate: number | null };

// One white tile per country: flag and currency code on top, what $1 buys below.
export function Rates() {
  const [rates, setRates] = useState<Rate[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/rates").then((r) => r.json()).then(setRates).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 md:gap-3">
      {(rates ?? Array.from({ length: 6 }, () => null)).map((r, i) => (
        <div key={r?.symbol ?? i} className="rounded-[24px] bg-white p-5">
          <div className="flex items-center justify-between">
            <Flag iso={r?.iso} size={28} />
            <span className="text-[13px] font-semibold text-muted">{r?.currency}</span>
          </div>
          <div className="mt-10 h-[28px] text-[26px] leading-[28px] font-semibold tracking-[-0.03em] tabular-nums">
            {r?.rate ? (
              <AnimatedNumber value={r.rate.toLocaleString("en-US", { maximumFractionDigits: r.rate > 100 ? 0 : 2 })} />
            ) : r ? (
              <span className="text-faint">—</span>
            ) : (
              <div className="skeleton h-[20px] w-16 mt-[4px]" />
            )}
          </div>
          <div className="mt-3 text-[14px] font-medium tracking-[-0.01em]">
            {r ? r.country : <div className="skeleton h-[12px] w-20 my-[4px]" />}
          </div>
          <div className="mt-0.5 text-[12px] text-muted flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${r?.rate ? "bg-[var(--live)]" : "bg-faint"}`} />
            {r ? (r.rate ? "Live" : "No traders yet") : "Loading"}
          </div>
        </div>
      ))}
    </div>
  );
}
