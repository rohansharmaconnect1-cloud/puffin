"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "../Header";

// Icons are built from separate parts so each can move on its own (see .ico-* in globals.css):
// Overview's four panels swap sizes, Send's arrow launches up-right, Get paid's arrow drops
// down-left, Sign out's arrow slides toward the door.
function OverviewIcon() {
  return (
    <svg className="ico ico-grid" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
      {/* Attributes are the resting layout (fallback); CSS animates y/height where supported. */}
      <rect className="g-a" x="4" y="4" width="6" height="9" rx="1.5" />
      <rect className="g-b" x="4" y="16" width="6" height="4" rx="1.5" />
      <rect className="g-c" x="14" y="4" width="6" height="4" rx="1.5" />
      <rect className="g-d" x="14" y="11" width="6" height="9" rx="1.5" />
    </svg>
  );
}

function ArrowIcon({ kind }: { kind: "send" | "receive" }) {
  return (
    <svg className={`ico ico-${kind}`} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g className="arrow">{kind === "send" ? <path d="M7 17L17 7M9 7h8v8" /> : <path d="M17 7L7 17M15 17H7V9" />}</g>
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg className="ico ico-out" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3" />
      <g className="arrow">
        <path d="M10 16l-4-4 4-4M6 12h10" />
      </g>
    </svg>
  );
}

const NAV = [
  { href: "/dashboard", label: "Overview", icon: <OverviewIcon /> },
  { href: "/dashboard/send", label: "Send", icon: <ArrowIcon kind="send" /> },
  { href: "/dashboard/get-paid", label: "Get paid", icon: <ArrowIcon kind="receive" /> },
];

const ROW = 44; // h-11
const GAP = 4; // gap-1

export function Sidebar({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
    router.replace("/");
    router.refresh();
  }

  const isActive = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  const current = NAV.findIndex((n) => isActive(n.href));
  const item = (on: boolean) =>
    `nav-item relative z-[1] flex items-center gap-3 h-11 px-3 rounded-[14px] text-[15px] transition-colors duration-300 ${
      on ? "text-ink font-medium" : "text-muted hover:text-ink"
    }`;

  return (
    <>
      {/* Desktop: fixed left panel */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col border-r border-line bg-white px-4 py-7 z-30">
        <Link href="/" aria-label="Puffin home" className="px-3">
          <Wordmark size={24} />
        </Link>
        <nav className="relative mt-10 flex flex-col gap-1">
          {/* One highlight that glides to whichever item is open */}
          <span
            aria-hidden
            className="absolute left-0 right-0 top-0 h-11 rounded-[14px] bg-soft transition-[transform,opacity] duration-500 ease-[var(--ease)]"
            style={{ transform: `translateY(${Math.max(current, 0) * (ROW + GAP)}px)`, opacity: current < 0 ? 0 : 1 }}
          />
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} data-active={i === current} className={item(i === current)}>
              {n.icon}
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="flex items-center gap-3 px-3 py-3">
            <span className="size-9 shrink-0 rounded-full bg-puffin-soft text-puffin grid place-items-center text-[14px] font-medium">
              {name.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="text-[14px] font-medium truncate">{name}</div>
              <div className="text-[12px] text-muted truncate">{email}</div>
            </div>
          </div>
          <button onClick={signOut} disabled={leaving} className={`${item(false)} w-full hover:bg-soft`}>
            <SignOutIcon />
            {leaving ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Phone and tablet: slim top bar with the same items */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-line">
        <div className="flex items-center justify-between px-5 h-14">
          <Link href="/" aria-label="Puffin home">
            <Wordmark size={21} />
          </Link>
          <button onClick={signOut} disabled={leaving} className="nav-item h-9 px-3 -mr-3 inline-flex items-center gap-2 text-[14px] text-muted">
            <SignOutIcon />
            {leaving ? "…" : "Sign out"}
          </button>
        </div>
        <nav className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              data-active={i === current}
              className={`${item(i === current)} h-9 shrink-0 text-[14px] ${i === current ? "bg-soft" : ""}`}
            >
              {n.icon}
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
