import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EXPLORER,
  TOKENS,
  type LocalSymbol,
} from "../../../../agent/constants";
import { getPayment, type PaymentRecord } from "@/lib/store";
import { Flag } from "@/components/Flag";
import { Wordmark } from "@/components/Header";
import { ReceiverHelp } from "@/components/ReceiverHelp";

// Every receipt is looked up per request, so there is nothing to prerender.
export const instant = false;

export default async function Receipt({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const p = id === "demo" ? SAMPLE : await getPayment(id);
  if (!p) notFound();
  // Test-account payments are made up, so they get no chain links.
  const sample = id === "demo" || !!p.sample;
  const t = TOKENS[p.currency as LocalSymbol];
  const received = p.received
    ? Number(p.received).toLocaleString("en-US", {
        maximumFractionDigits: t.currency === "IDR" ? 0 : 2,
      })
    : "—";

  return (
    <main className="min-h-dvh grid place-items-center px-5 py-16 bg-soft">
      <div
        className="rise sq bg-white card-shadow w-full max-w-[440px] p-8"
        style={{ ["--r" as string]: "32px" }}
      >
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Puffin home">
            <Wordmark size={18} />
          </Link>
          <span className="text-[13px] text-muted capitalize">
            {sample ? "Sample" : p.status}
          </span>
        </div>
        <div className="mt-10 text-[13px] text-muted">They received</div>
        <div className="mt-1 flex items-center gap-3">
          <span className="text-[48px] leading-none font-medium tracking-[-0.045em]">
            {received} {t.currency}
          </span>
          <Flag iso={t.iso} size={26} />
        </div>
        <p className="mt-2 text-[15px] text-muted">
          from ${Number(p.amountUsd).toFixed(2)} · {t.country}
        </p>
        <dl className="mt-8 border-t border-line text-[14px]">
          <Row k="From" v={short(p.payer)} />
          <Row k="To" v={short(p.recipient)} />
          <Row k="Date" v={new Date(p.createdAt).toLocaleString("en-US")} />
        </dl>
        {sample ? (
          <p className="mt-6 text-[13px] text-muted">
            This is a sample receipt. Real ones link to each step on Celo.
          </p>
        ) : (
          <div className="mt-6 flex flex-wrap gap-2">
            <a
              className="link-chip"
              target="_blank"
              href={/* batch rows add "-1", "-2" after the hash */ `${EXPLORER}/tx/${p.id.slice(0, 66)}`}
            >
              Payment ↗
            </a>
            {p.swapHash && (
              <a
                className="link-chip"
                target="_blank"
                href={`${EXPLORER}/tx/${p.swapHash}`}
              >
                Swap ↗
              </a>
            )}
            {p.payoutHash && (
              <a
                className="link-chip"
                target="_blank"
                href={`${EXPLORER}/tx/${p.payoutHash}`}
              >
                Payout ↗
              </a>
            )}
            {p.refundHash && (
              <a
                className="link-chip"
                target="_blank"
                href={`${EXPLORER}/tx/${p.refundHash}`}
              >
                Refund ↗
              </a>
            )}
          </div>
        )}
        {!sample && p.status === "delivered" && (
          <ReceiverHelp token={t.address} symbol={p.currency} decimals={t.decimals} currency={t.currency} />
        )}
      </div>
    </main>
  );
}

// Matches the ?demo=success preview on the home page. Made-up wallets, no transactions.
const SAMPLE: PaymentRecord = {
  id: "demo",
  status: "delivered",
  payer: "0x3b8E5a1C7d9F2e4A6c8B0d1E3f5A7c9B1d3E5f7A",
  recipient: "0x7a2Fd1c4B9e3A6d8E0f2C5b7A9D1e3F5c7B9d4E2",
  currency: "wBRL",
  amountUsd: "5",
  received: "27.98",
  createdAt: Date.UTC(2026, 10, 29, 18, 4),
  updatedAt: Date.UTC(2026, 10, 29, 18, 4),
};

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-3.5 border-b border-line">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono text-[13px]">{v}</dd>
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
