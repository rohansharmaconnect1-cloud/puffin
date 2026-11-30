"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Wordmark({ size = 21 }: { size?: number }) {
  return (
    <span className="inline-flex items-baseline gap-[3px] font-medium tracking-[-0.04em]" style={{ fontSize: size }}>
      puffin
      <span className="rounded-full bg-puffin" style={{ width: size * 0.26, height: size * 0.26 }} />
    </span>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-30 px-4 pt-3">
      <nav
        className={`mx-auto max-w-[1100px] h-[56px] pl-6 pr-2 flex items-center rounded-full transition-[background,box-shadow,backdrop-filter] duration-500 ${
          scrolled
            ? "bg-white/80 backdrop-blur-xl shadow-[inset_0_1px_0_#fff,0_0_0_1px_var(--line),0_10px_30px_-14px_rgba(10,20,60,0.25)]"
            : "bg-white shadow-[inset_0_1px_0_#fff,0_0_0_1px_var(--line)]"
        }`}
      >
        <Link href="/" aria-label="Puffin home">
          <Wordmark />
        </Link>
        <div className="ml-10 hidden md:flex items-center gap-7 text-[14px] text-muted">
          <a href="#how" className="hover:text-ink transition-colors duration-200">How it works</a>
          <a href="#rates" className="hover:text-ink transition-colors duration-200">Rates</a>
          <a href="#proof" className="hover:text-ink transition-colors duration-200">Proof</a>
          <a href="#faq" className="hover:text-ink transition-colors duration-200">FAQ</a>
        </div>
        <a
          href="#send"
          className="btn ml-auto h-10 px-5 rounded-full text-[14px] grid place-items-center"
        >
          Send money
        </a>
      </nav>
    </header>
  );
}
