"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Puffin mark + "puffin." wordmark. The mark sits on the text's centre line.
export function Wordmark({ size = 21 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-[0.32em] font-medium tracking-[-0.04em]" style={{ fontSize: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/puffin-mark.svg" alt="" width={size * 1.35} height={size * 1.35} className="shrink-0" style={{ width: size * 1.35, height: size * 1.35 }} />
      <span className="inline-flex items-baseline gap-[3px]">
        puffin
        <span className="rounded-full bg-puffin" style={{ width: size * 0.26, height: size * 0.26 }} />
      </span>
    </span>
  );
}

const LINKS = [
  ["/#how", "How it works"],
  ["/#rates", "Rates"],
  ["/#proof", "Safety"],
  ["/get-paid", "Get paid"],
] as const;

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-30 px-5 pt-6 flex justify-center pointer-events-none [&>nav]:pointer-events-auto">
      <nav
        className={`w-full md:w-auto h-[64px] pl-7 pr-2 flex items-center gap-2 rounded-full transition-[background,box-shadow,backdrop-filter] duration-500 ${
          scrolled
            ? "bg-white/80 backdrop-blur-xl shadow-[0_0_0_1px_var(--line),0_12px_36px_-16px_rgba(10,20,60,0.28)]"
            : "bg-white shadow-[0_0_0_1px_var(--line),0_6px_24px_-18px_rgba(10,20,60,0.25)]"
        }`}
      >
        <Link href="/" aria-label="Puffin home" className="mr-6">
          <Wordmark size={23} />
        </Link>
        <div className="hidden md:flex items-center text-[15px] text-muted">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="h-10 px-4 rounded-full grid place-items-center hover:text-ink hover:bg-soft transition-colors duration-200"
            >
              {label}
            </Link>
          ))}
        </div>
        <Link
          href="/signin"
          className="hidden md:grid ml-auto h-10 px-4 rounded-full place-items-center text-[15px] text-muted hover:text-ink hover:bg-soft transition-colors duration-200"
        >
          Sign in
        </Link>
        <Link
          href="/#send"
          className="btn ml-auto md:ml-1 h-12 px-6 rounded-full text-[15px] grid place-items-center"
        >
          Send money
        </Link>
      </nav>
    </header>
  );
}
