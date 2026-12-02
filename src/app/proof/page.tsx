import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Flag } from "@/components/Flag";
import { Header, Wordmark } from "@/components/Header";
import { local, short } from "@/lib/format";
import { AGENT_ADDRESS, AGENT_ID, agentStatus, allPayouts, isTagged } from "@/lib/proof";
import { EXPLORER, TOKENS } from "../../../agent/constants";

export const metadata: Metadata = {
  title: "Proof · Puffin",
  description: "Every real Puffin payout, read from Celo mainnet with its transactions and hackathon attribution tag.",
};

// Live data from Celo and Puffin's records, so it renders per request.
export const instant = false;

export default async function ProofPage() {
  await connection();
  const [payouts, agent] = await Promise.all([allPayouts(), agentStatus()]);
  const tags = await Promise.all(payouts.slice(0, 30).map((p) => isTagged(p.payoutHash)));
  const totalUsd = payouts.reduce((s, p) => s + p.amountUsd, 0);
  const countries = new Set(payouts.map((p) => TOKENS[p.currency].country)).size;

  return (
    <main className="min-h-dvh bg-white">
      <Header />
      <section className="mx-auto max-w-[920px] px-6 pt-32 md:pt-40 pb-24">
        <div className="rise">
          <span className="badge">
            <span className="live-dot" /> Proof
          </span>
          <h1 className="display mt-6 text-[40px] md:text-[56px]">Every real payment, on Celo.</h1>
          <p className="mt-4 max-w-[560px] text-[18px] leading-[1.5] text-muted">
            These come straight from Celo mainnet. Open any transaction to check it yourself.
          </p>
        </div>

        {/* Totals */}
        <dl className="rise mt-10 grid grid-cols-3 divide-x divide-line border-y border-line" style={{ animationDelay: "80ms" }}>
          <Stat k="Real payouts" v={String(payouts.length)} />
          <Stat k="Sent" v={`$${totalUsd.toFixed(2)}`} />
          <Stat k="Countries" v={String(countries)} />
        </dl>

        {/* Agent */}
        <section className="rise mt-8 dash-card sq p-6" style={{ ["--r" as string]: "24px", animationDelay: "140ms" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Wordmark size={18} />
              <span className="text-[14px] text-muted">agent #{AGENT_ID}</span>
            </div>
            <span className="inline-flex items-center gap-2 text-[14px]">
              <span className={`size-2 rounded-full ${agent.online ? "bg-[#3f9b6e]" : "bg-[#d14343]"}`} />
              {agent.online ? "Online" : "Unreachable right now"}
            </span>
          </div>
          <div className="mt-4 grid sm:grid-cols-3 gap-3 text-[14px]">
            <a href={`${EXPLORER}/address/${AGENT_ADDRESS}`} target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
              Wallet <span className="font-mono text-ink">{short(AGENT_ADDRESS)}</span> ↗
            </a>
            <span className="text-muted">
              Registered on Celo (ERC-8004) as <span className="text-ink">#{AGENT_ID}</span>
            </span>
            {agent.online && (
              <span className="text-muted">
                Fuel for <span className="text-ink">~{agent.paymentsOfGasLeft}</span> payments
              </span>
            )}
          </div>
        </section>

        {/* Payouts */}
        <section className="rise mt-8" style={{ animationDelay: "200ms" }}>
          <h2 className="text-[17px] font-medium tracking-[-0.02em]">Payouts</h2>
          {payouts.length === 0 ? (
            <p className="mt-4 text-[14px] text-muted">No payouts yet.</p>
          ) : (
            <ul className="mt-3 border-t border-line">
              {payouts.map((p, i) => {
                const t = TOKENS[p.currency];
                const tag = tags[i];
                return (
                  <li key={p.payoutHash} className="py-4 border-b border-line flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Flag iso={t.iso} size={28} />
                    <div className="min-w-[180px] flex-1">
                      <div className="text-[15px] font-medium">
                        ${p.amountUsd.toFixed(2)} → {local(p.received, t.currency ?? "")}
                      </div>
                      <div className="text-[12px] text-muted">
                        {new Date(p.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · to{" "}
                        <span className="font-mono">{short(p.recipient)}</span> · {p.via === "site" ? "via the site" : "via the agent"}
                      </div>
                    </div>
                    <span className="font-mono text-[12px] text-muted">{p.number}</span>
                    <span
                      className={`text-[12px] ${tag ? "text-[#3f9b6e]" : "text-muted"}`}
                      title="ERC-8021 attribution tag for the Celo hackathon"
                    >
                      {tag === true ? "Tagged ✓" : tag === false ? "Untagged" : "Tag check pending"}
                    </span>
                    <div className="flex gap-1.5">
                      {p.receiptId && (
                        <Link href={`/r/${p.receiptId}`} className="link-chip">
                          Receipt
                        </Link>
                      )}
                      {p.paymentHash && <Tx label="Payment" hash={p.paymentHash} />}
                      {p.swapHash && <Tx label="Swap" hash={p.swapHash} />}
                      <Tx label="Payout" hash={p.payoutHash} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </section>
    </main>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="py-5 text-center">
      <dd className="text-[28px] font-medium tracking-[-0.03em] tabular-nums">{v}</dd>
      <dt className="text-[13px] text-muted">{k}</dt>
    </div>
  );
}

function Tx({ label, hash }: { label: string; hash: string }) {
  return (
    <a href={`${EXPLORER}/tx/${hash}`} target="_blank" rel="noreferrer" className="link-chip">
      {label} ↗
    </a>
  );
}
