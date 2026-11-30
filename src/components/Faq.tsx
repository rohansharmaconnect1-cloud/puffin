"use client";
import { useState } from "react";

// Accordion that opens and closes smoothly (height eases via grid rows), with a plus that
// turns into a minus as its vertical bar rotates flat and fades.
export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="border-t border-line">
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className="border-b border-line">
            <button
              className="w-full flex items-center justify-between gap-6 py-6 text-left text-[18px] tracking-[-0.02em]"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              {q}
              <span className="relative size-[14px] shrink-0 text-ink/60" aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rounded-full bg-current" />
                <span
                  className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 rounded-full bg-current transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `translateX(-50%) rotate(${isOpen ? 90 : 0}deg)`, opacity: isOpen ? 0 : 1 }}
                />
              </span>
            </button>
            <div
              className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
            >
              <div className="overflow-hidden">
                <p className="pb-6 max-w-[560px] text-[16px] leading-relaxed text-muted">{a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
