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
    <div className="grid grid-cols-2 md:grid-cols-3 border-l border-t border-line">
      {(rates ?? Array.from({ length: 6 }, () => null)).map((r, i) => (
        <div key={r?.symbol ?? i} className="border-r border-b border-line p-6 md:p-8 min-h-[150px] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <Flag iso={r?.iso} size={32} />
            <span className="font-mono text-[11px] tracking-[0.08em] uppercase text-muted flex items-center gap-1.5">
              <span className={`size-1.5 rounded-full ${r?.rate ? "bg-puffin" : "bg-faint"}`} />
              {r ? (r.rate ? "Live" : "Waiting for traders") : "…"}
            </span>
          </div>
          <div>
            <div className="text-[15px] text-muted">{r?.country ?? " "}</div>
            <div className="text-[22px] md:text-[26px] font-semibold tracking-tight">
              {r?.rate ? (
                <>
                  $1 = <AnimatedNumber value={r.rate.toLocaleString("en-US", { maximumFractionDigits: r.rate > 100 ? 0 : 2 })} />{" "}
                  {r.currency}
                </>
              ) : (
                <span className="text-faint">{r ? `— ${r.currency}` : " "}</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
