"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PuffinMark } from "./PuffinMark";

// Puffin mark + "puffin" wordmark. The mark sits on the text's centre line.
export function Wordmark({ size = 21 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-[0.32em] font-medium tracking-[-0.04em]" style={{ fontSize: size }}>
      <PuffinMark style={{ width: size * 1.35, height: size * 1.35 }} />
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
        scrolled ? "bg-page/90 backdrop-blur-xl border-line" : "bg-page border-transparent"
      }`}
    >
      <nav className="h-16 px-[var(--pad)] flex items-center gap-1">
        <Link href="/" aria-label="Puffin home" className="mr-8">
          <Wordmark size={20} />
        </Link>
        <div className="hidden md:flex items-center gap-7 text-[15px] text-muted">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hover:text-ink transition-colors duration-200">
              {label}
            </Link>
          ))}
        </div>
        <Link href="/signin" className="hidden md:inline ml-auto mr-6 text-[15px] text-muted hover:text-ink transition-colors duration-200">
          Sign in
        </Link>
        <Link href="/#send" className="cta cta-main ml-auto md:ml-0 h-10 px-4 text-[15px]">
          Send money
        </Link>
      </nav>
    </header>
  );
}
