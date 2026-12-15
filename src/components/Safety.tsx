import type { CSSProperties } from "react";
import Link from "next/link";
import { Reveal } from "./Reveal";

// Small Unsplash city photo, blurred behind each card by .tile (São Paulo, Lagos, Jakarta).
export const city = (id: string) => ({ "--city": `url(https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=60&w=900)` }) as CSSProperties;
export const CITY = { saoPaulo: "1645918899630-85e2f3132a84", lagos: "1765475467677-579353b25ce0", jakarta: "1679239108020-aca50acd5f00" };

// Feature rows: a square card with a line drawing (public/art, built by art/build.mjs) beside a heading,
// one sentence and a link.
const ROWS = [
  ["/art/checks.svg", CITY.saoPaulo, "Nothing moves until it checks out.", "Puffin confirms your dollars arrived, the amount is right and the recipient is the one you chose. Then it pays.", "#how", "See how it works"],
  ["/art/refund.svg", CITY.lagos, "If it can't pay, you get it back.", "When a payment can't go through, your dollars go straight back to your wallet. No form, no waiting on support.", "#faq", "Read the questions"],
  ["/art/ledger.svg", CITY.jakarta, "Every payment is public.", "Each one is recorded on Celo, and our agent is registered on-chain as #10183. Anyone can check.", "/proof", "See real payments"],
];

export function Safety() {
  return (
    <div className="flex flex-col gap-20 md:gap-28">
      {ROWS.map(([src, photo, title, body, href, cta]) => (
        <div key={title} className="g gap-y-8 items-center">
          <Reveal className="col-span-12 sm:col-span-6 lg:col-start-3 lg:col-span-4">
            <div className="tile aspect-square grid place-items-center" style={city(photo)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="w-[88%]" />
            </div>
          </Reveal>
          <Reveal delay={100} className="col-span-12 sm:col-span-6 lg:col-start-8 lg:col-span-4 flex flex-col gap-6">
            <h3 className="h2 max-w-[11em]">{title}</h3>
            <p className="max-w-[340px] text-[17px] leading-relaxed text-muted">{body}</p>
            <Link href={href} className="ulink">
              {cta}
            </Link>
          </Reveal>
        </div>
      ))}
    </div>
  );
}
