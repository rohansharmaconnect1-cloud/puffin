import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { local, short, usd } from "@/lib/format";
import { listRecipients } from "@/lib/recipients";
import { paymentsForUser, type PaymentRecord } from "@/lib/store";
import { Flag } from "@/components/Flag";
import { DashHeader } from "@/components/dashboard/DashHeader";
import { MonthChart, type Month } from "@/components/dashboard/MonthChart";
import { People } from "@/components/dashboard/People";
import { TOKENS, type LocalSymbol } from "../../../agent/constants";

export const metadata: Metadata = { title: "Dashboard · Puffin" };

// Per-account data behind a session cookie: always rendered per request.
export const instant = false;

// Refunded and failed payments didn't cost anything, so they don't count as "sent".
const counts = (p: PaymentRecord) => p.status === "delivered" || p.status === "processing";

export default async function Dashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");

  const payments = paymentsForUser(user);
  const saved = listRecipients(user.id);
  const names = new Map(saved.map((r) => [r.wallet.toLowerCase(), r.name]));

  // Last six months, oldest first.
  const now = new Date();
  const months: Month[] = Array.from({ length: 6 }, (_, k) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (5 - k), 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const inMonth = payments.filter((p) => counts(p) && p.createdAt >= start.getTime() && p.createdAt < end.getTime());
    return {
      label: start.toLocaleString("en-US", { month: "short" }),
      total: inMonth.reduce((s, p) => s + Number(p.amountUsd), 0),
      count: inMonth.length,
    };
  });
  const [prev, cur] = months.slice(-2);
  const monthName = now.toLocaleString("en-US", { month: "long" });
  const prevName = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleString("en-US", { month: "long" });
  const diff = cur.total - prev.total;

  const people = saved.map((r) => {
    const t = TOKENS[r.currency];
    return { id: r.id, name: r.name, wallet: r.wallet, currency: r.currency, code: t.currency, iso: t.iso ?? "" };
  });

  return (
    <main className="min-h-dvh bg-white">
      <DashHeader />
      <div className="mx-auto max-w-[1120px] px-6 pt-32 md:pt-36 pb-24">
        {/* Greeting */}
        <div className="rise flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="display text-[40px] md:text-[48px]">Hi, {user.name}</h1>
            <p className="mt-3 text-[17px] text-muted">Everything you&apos;ve sent, and the people you pay.</p>
            {user.test && (
              <span className="badge mt-4">
                Test account · sample data, no real money
              </span>
            )}
          </div>
          <a href="/api/export" className="link-chip self-start md:self-auto" download>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
            Download CSV
          </a>
        </div>

        <div className="mt-10 grid lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="flex flex-col gap-6 min-w-0">
            {/* This month */}
            <section className="rise dash-card sq p-6 md:p-7" style={{ ["--r" as string]: "28px", animationDelay: "80ms" }}>
              <div className="eyebrow">Sent in {monthName}</div>
              <div className="mt-2 text-[44px] leading-none font-medium tracking-[-0.045em]">{usd(cur.total)}</div>
              <p className="mt-3 text-[14px] text-muted">
                {cur.count} payment{cur.count === 1 ? "" : "s"}
                {prev.total > 0 &&
                  ` · ${diff === 0 ? `same as ${prevName}` : `${usd(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than ${prevName}`}`}
              </p>
              <MonthChart months={months} />
            </section>

            {/* History */}
            <section className="rise dash-card sq p-6 md:p-7" style={{ ["--r" as string]: "28px", animationDelay: "160ms" }}>
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-medium tracking-[-0.02em]">Payments</h2>
                <span className="text-[13px] text-muted">{payments.length} total</span>
              </div>
              {payments.length === 0 ? (
                <p className="mt-6 text-[14px] text-muted">
                  Nothing yet. <Link href="/#send" className="text-ink underline underline-offset-2">Send your first payment</Link>.
                </p>
              ) : (
                <ul className="mt-3 -mx-2">
                  {payments.map((p) => {
                    const t = TOKENS[p.currency as LocalSymbol];
                    const who = names.get(p.recipient.toLowerCase()) ?? short(p.recipient);
                    return (
                      <li key={p.id}>
                        <Link href={`/r/${p.id}`} className="flex items-center gap-3 rounded-[16px] px-2 py-3 hover:bg-soft transition-colors duration-200">
                          <Flag iso={t?.iso} size={32} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[15px] font-medium truncate">{who}</div>
                            <div className="text-[12px] text-muted">
                              {new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </div>
                          </div>
                          <Status status={p.status} />
                          <div className="w-[120px] text-right">
                            <div className={`text-[15px] font-medium tabular-nums ${counts(p) ? "" : "text-muted line-through decoration-1"}`}>
                              {usd(Number(p.amountUsd))}
                            </div>
                            <div className="text-[12px] text-muted tabular-nums truncate">
                              {p.received ? local(Number(p.received), t?.currency ?? "") : "Sent back"}
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="rise lg:sticky lg:top-28" style={{ animationDelay: "120ms" }}>
            <People initial={people} />
          </div>
        </div>
      </div>
    </main>
  );
}

const STATUS: Record<string, [string, string]> = {
  delivered: ["Delivered", "#3f9b6e"],
  processing: ["Processing", "var(--puffin)"],
  refunded: ["Refunded", "#c08a2b"],
  failed: ["Failed", "#d14343"],
};

function Status({ status }: { status: string }) {
  const [label, color] = STATUS[status] ?? [status, "var(--faint)"];
  return (
    <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] text-muted">
      <span className="size-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
