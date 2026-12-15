"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { CITY, city } from "@/lib/city";

// Line drawings from public/art (built by art/build.mjs), each with a heading, one sentence and a link.
const ROWS = [
  ["/art/checks.svg", CITY.saoPaulo, "Nothing moves until it checks out.", "Puffin confirms your dollars arrived, the amount is right and the recipient is the one you chose. Then it pays.", "#how", "See how it works"],
  ["/art/refund.svg", CITY.lagos, "If it can't pay, you get it back.", "When a payment can't go through, your dollars go straight back to your wallet. No form, no waiting on support.", "#faq", "Read the questions"],
  ["/art/ledger.svg", CITY.jakarta, "Every payment is public.", "Each one is recorded on Celo, and our agent is registered on-chain as #10183. Anyone can check.", "/proof", "See real payments"],
];

function Card({ src, photo, className = "", style }: { src: string; photo: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={`tile aspect-square grid place-items-center ${className}`} style={{ ...city(photo), ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="w-[86%]" />
    </div>
  );
}

// Desktop: the card stays pinned on the right and fades to the next drawing as each block of text on the left
// reaches the middle of the screen. Phone: each block shows its own card above it.
export function Safety() {
  const [active, setActive] = useState(0);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    blocks.current.forEach((b) => b && io.observe(b));
    return () => io.disconnect();
  }, []);

  return (
    <div className="g">
      <div className="hidden lg:block lg:col-start-8 lg:col-span-4 lg:row-start-1">
        <div className="sticky top-[calc(50vh-min(18vw,220px))] aspect-square max-w-[440px]">
          {ROWS.map(([src, photo], i) => (
            <Card
              key={src}
              src={src}
              photo={photo}
              className="transition-[opacity,transform] duration-700 ease-[var(--ease)]"
              // inline: .tile sets position:relative outside Tailwind's layers, which would beat an `absolute` class
              style={{ position: "absolute", inset: 0, opacity: active === i ? 1 : 0, transform: active === i ? "none" : `translateY(${i < active ? -16 : 16}px)` }}
            />
          ))}
        </div>
      </div>
      <div className="col-span-12 lg:col-start-2 lg:col-span-4 lg:row-start-1 flex flex-col gap-20 lg:gap-0">
        {ROWS.map(([src, photo, title, body, href, cta], i) => (
          <div
            key={title}
            ref={(el) => {
              blocks.current[i] = el;
            }}
            data-i={i}
            className={`flex flex-col justify-center gap-6 lg:min-h-[78vh] transition-opacity duration-500 ${active === i ? "" : "lg:opacity-35"}`}
          >
            <Card src={src} photo={photo} className="lg:hidden max-w-[420px] mb-2" />
            <h3 className="h2 max-w-[11em]">{title}</h3>
            <p className="max-w-[340px] text-[17px] leading-relaxed text-muted">{body}</p>
            <Link href={href} className="ulink">
              {cta}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
