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
    <header
      className={`fixed inset-x-0 top-0 z-30 border-b transition-[background,border-color] duration-300 ${
        scrolled ? "bg-white/80 backdrop-blur-xl border-line" : "border-transparent"
      }`}
    >
      <nav className="mx-auto max-w-[1200px] h-16 px-6 flex items-center gap-1">
        <Link href="/" aria-label="Puffin home" className="mr-6">
          <Wordmark size={21} />
        </Link>
        <div className="hidden md:flex items-center text-[15px] text-muted">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="h-9 px-3 rounded-[6px] grid place-items-center hover:text-ink hover:bg-soft transition-colors duration-200">
              {label}
            </Link>
          ))}
        </div>
        <Link href="/signin" className="cta cta-soft hidden md:inline-flex ml-auto h-9">
          Sign in
        </Link>
        <Link href="/#send" className="cta cta-ink ml-auto md:ml-1.5 h-9">
          Send money
        </Link>
      </nav>
    </header>
  );
}
