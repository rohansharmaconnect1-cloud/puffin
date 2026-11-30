"use client";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { Flag } from "./Flag";

type Rate = { symbol: string; country: string; flag: string; iso: string; currency: string; rate: number | null };

export function Rates() {
  const [rates, setRates] = useState<Rate[] | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/rates").then((r) => r.json()).then(setRates).catch(() => {});
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="sq bg-white card-shadow p-2" style={{ ["--r" as string]: "26px" }}>
      {(rates ?? Array.from({ length: 6 }, () => null)).map((r, i) => (
        <div
          key={r?.symbol ?? i}
          className="flex items-center gap-4 px-4 py-4 rounded-2xl transition-colors duration-200 hover:bg-soft"
        >
          <Flag iso={r?.iso} size={30} />
          <div className="flex-1 min-w-0">
            {r ? (
              <>
                <div className="text-[16px] font-medium tracking-[-0.02em]">{r.country}</div>
                <div className="text-[13px] text-muted">{r.currency}</div>
              </>
            ) : (
              <>
                <div className="skeleton h-[14px] w-24 my-[4px]" />
                <div className="skeleton h-[11px] w-10 mt-[7px]" />
              </>
            )}
          </div>
          <div className="text-right">
            <div className="text-[18px] font-medium tracking-[-0.03em] tabular-nums">
              {r?.rate ? (
                <AnimatedNumber value={r.rate.toLocaleString("en-US", { maximumFractionDigits: r.rate > 100 ? 0 : 2 })} />
              ) : (
                <span className="text-faint">—</span>
              )}
            </div>
            <div className="text-[12px] text-muted flex items-center justify-end gap-1.5">
              <span className={`size-1.5 rounded-full ${r?.rate ? "bg-puffin" : "bg-faint"}`} />
              {r ? (r.rate ? "Live" : "No traders yet") : "Loading"}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
