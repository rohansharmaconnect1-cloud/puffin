import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { local, requestTime, short, usd } from "@/lib/format";
import { listRecipients } from "@/lib/recipients";
import { paymentsForUser, type PaymentRecord } from "@/lib/store";
import { Flag } from "@/components/Flag";
import { SpendChart } from "@/components/dashboard/SpendChart";
import { People } from "@/components/dashboard/People";
import { EXPLORER, TOKENS, type LocalSymbol } from "../../../agent/constants";

export const metadata: Metadata = { title: "Dashboard · Puffin" };

// Per-account data behind a session cookie: always rendered per request.
export const instant = false;

// Refunded and failed payments didn't cost anything, so they don't count as "sent".
const counts = (p: PaymentRecord) => p.status === "delivered" || p.status === "processing";

export default async function Dashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/signin");

  const payments = await paymentsForUser(user);
  const saved = await listRecipients(user.id);
  const names = new Map(saved.map((r) => [r.wallet.toLowerCase(), r.name]));

  // What the chart plots: every payment that cost money, as (time, dollars).
  const spend = payments.filter(counts).map((p) => ({ t: p.createdAt, usd: Number(p.amountUsd) }));
  const now = requestTime();

  const people = saved.map((r) => {
    const t = TOKENS[r.currency];
    return { id: r.id, name: r.name, wallet: r.wallet, currency: r.currency, code: t.currency, iso: t.iso ?? "" };
  });

  return (
    <main>
      <div className="mx-auto max-w-[1080px] px-6 lg:px-10 pt-8 lg:pt-14 pb-24">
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

        <div className="mt-10 grid xl:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="flex flex-col gap-6 min-w-0">
            {/* This month */}
            <section className="rise dash-card sq p-6 md:p-7" style={{ ["--r" as string]: "28px", animationDelay: "80ms" }}>
              <SpendChart payments={spend} now={now} />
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
                      <li key={p.id} className="flex items-center gap-1">
                        <Link href={`/r/${p.id}`} className="flex-1 min-w-0 flex items-center gap-3 rounded-[16px] px-2 py-3 hover:bg-soft transition-colors duration-200">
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
                        {/* Real payments link straight to Celo's public record; samples have none. */}
                        {!p.sample && (p.payoutHash ?? p.id).startsWith("0x") ? (
                          <a
                            href={`${EXPLORER}/tx/${p.payoutHash ?? p.refundHash ?? p.id.slice(0, 66)}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="View on Celoscan"
                            title="View on Celoscan"
                            className="size-9 shrink-0 rounded-full grid place-items-center text-faint hover:text-ink hover:bg-soft transition-colors duration-200"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M7 17L17 7M9 7h8v8" />
                            </svg>
                          </a>
                        ) : (
                          <span className="size-9 shrink-0" />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="rise xl:sticky xl:top-10" style={{ animationDelay: "120ms" }}>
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
