"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Puffin mark + "puffin" wordmark. The mark sits on the text's centre line.
export function Wordmark({ size = 21 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-[0.32em] font-medium tracking-[-0.04em]" style={{ fontSize: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/puffin-mark.svg" alt="" width={size * 1.35} height={size * 1.35} className="shrink-0" style={{ width: size * 1.35, height: size * 1.35 }} />
      <span>puffin</span>
    </span>
  );
}

const LINKS = [
  ["/#how", "How it works"],
  ["/#rates", "Rates"],
  ["/proof", "Proof"],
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
    <header className="fixed inset-x-0 top-0 z-30 px-3 pt-3 md:pt-4">
      <nav
        className={`mx-auto max-w-[1200px] h-16 pl-5 pr-2.5 flex items-center gap-1 rounded-full transition-[background,box-shadow] duration-300 ${
          scrolled ? "bg-white/85 backdrop-blur-xl shadow-[0_0_0_1px_var(--line),0_10px_30px_-18px_rgba(20,30,70,0.35)]" : "bg-white shadow-[0_0_0_1px_var(--line)]"
        }`}
      >
        <Link href="/" aria-label="Puffin home" className="mr-5">
          <Wordmark size={21} />
        </Link>
        <div className="hidden md:flex items-center text-[15px] font-medium text-muted">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="h-10 px-3.5 rounded-full grid place-items-center hover:text-ink hover:bg-soft transition-colors duration-200">
              {label}
            </Link>
          ))}
        </div>
        <Link href="/signin" className="cta cta-quiet hidden md:inline-flex ml-auto h-11 px-5 text-[15px]">
          Sign in
        </Link>
        <Link href="/#send" className="cta cta-main ml-auto md:ml-1.5 h-11 px-5 text-[15px]">
          Send money
        </Link>
      </nav>
    </header>
  );
}
