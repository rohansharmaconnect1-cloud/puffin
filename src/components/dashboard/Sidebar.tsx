"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "../Header";

const ICON = {
  overview: <path d="M4 13h6V4H4v9zm0 7h6v-4H4v4zm10 0h6v-9h-6v9zm0-16v4h6V4h-6z" />,
  send: <path d="M7 17L17 7M9 7h8v8" />,
  receive: <path d="M17 7L7 17M15 17H7V9" />,
  out: <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10" />,
};

const NAV = [
  { href: "/dashboard", label: "Overview", icon: ICON.overview },
  { href: "/dashboard/send", label: "Send", icon: ICON.send },
  { href: "/dashboard/get-paid", label: "Get paid", icon: ICON.receive },
];

function Icon({ d }: { d: React.ReactNode }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d}
    </svg>
  );
}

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

  const active = (href: string) => (href === "/dashboard" ? path === href : path.startsWith(href));
  const item = (on: boolean) =>
    `flex items-center gap-3 h-11 px-3 rounded-[14px] text-[15px] transition-colors duration-200 ${
      on ? "bg-soft text-ink font-medium" : "text-muted hover:text-ink hover:bg-soft/70"
    }`;

  return (
    <>
      {/* Desktop: fixed left panel */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-[248px] flex-col border-r border-line bg-white px-4 py-7 z-30">
        <Link href="/" aria-label="Puffin home" className="px-3">
          <Wordmark size={24} />
        </Link>
        <nav className="mt-10 flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={item(active(n.href))}>
              <Icon d={n.icon} />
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
          <button onClick={signOut} disabled={leaving} className={`${item(false)} w-full`}>
            <Icon d={ICON.out} />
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
          <button onClick={signOut} disabled={leaving} className="h-9 px-3 -mr-3 inline-flex items-center gap-2 text-[14px] text-muted">
            <Icon d={ICON.out} />
            {leaving ? "…" : "Sign out"}
          </button>
        </div>
        <nav className="flex gap-1 px-3 pb-2 overflow-x-auto">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`${item(active(n.href))} h-9 shrink-0 text-[14px]`}>
              <Icon d={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}
