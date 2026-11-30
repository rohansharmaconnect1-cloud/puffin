"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "../Header";

export function DashHeader() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function signOut() {
    setLeaving(true);
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
    router.replace("/signin");
    router.refresh();
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 px-5 pt-6 flex justify-center pointer-events-none [&>nav]:pointer-events-auto">
      <nav className="w-full md:w-auto h-[64px] pl-7 pr-2 flex items-center gap-2 rounded-full bg-white/85 backdrop-blur-xl shadow-[0_0_0_1px_var(--line),0_6px_24px_-18px_rgba(10,20,60,0.25)]">
        <Link href="/" aria-label="Puffin home" className="mr-6">
          <Wordmark size={23} />
        </Link>
        <div className="hidden md:flex items-center text-[15px] text-muted">
          <Link href="/dashboard" className="h-10 px-4 rounded-full grid place-items-center text-ink bg-soft">
            Dashboard
          </Link>
          <Link href="/get-paid" className="h-10 px-4 rounded-full grid place-items-center hover:text-ink hover:bg-soft transition-colors duration-200">
            Get paid
          </Link>
          <button
            onClick={signOut}
            disabled={leaving}
            className="h-10 px-4 rounded-full grid place-items-center hover:text-ink hover:bg-soft transition-colors duration-200"
          >
            {leaving ? "Signing out…" : "Sign out"}
          </button>
        </div>
        <button onClick={signOut} disabled={leaving} className="md:hidden ml-auto h-10 px-3 text-[14px] text-muted">
          {leaving ? "…" : "Sign out"}
        </button>
        <Link href="/#send" className="btn md:ml-4 h-12 px-5 md:px-6 rounded-full text-[15px] grid place-items-center">
          Send money
        </Link>
      </nav>
    </header>
  );
}
