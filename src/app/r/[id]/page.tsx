import Link from "next/link";
import { notFound } from "next/navigation";
import { EXPLORER, TOKENS, type LocalSymbol } from "../../../../agent/constants";
import { getPayment } from "@/lib/store";
import { Flag } from "@/components/Flag";
import { Wordmark } from "@/components/Header";

export default async function Receipt({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const p = getPayment(id);
  if (!p) notFound();
  const t = TOKENS[p.currency as LocalSymbol];
  const received = p.received
    ? Number(p.received).toLocaleString("en-US", { maximumFractionDigits: t.currency === "IDR" ? 0 : 2 })
    : "—";

  return (
    <main className="min-h-dvh grid place-items-center px-5 py-16 bg-soft">
      <div className="rise sq bg-white card-shadow w-full max-w-[440px] p-8" style={{ ["--r" as string]: "32px" }}>
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Puffin home">
            <Wordmark size={18} />
          </Link>
          <span className="text-[13px] text-muted capitalize">{p.status}</span>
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
        <div className="mt-6 flex flex-wrap gap-2">
          <a className="link-chip" target="_blank" href={`${EXPLORER}/tx/${p.id}`}>Payment ↗</a>
          {p.swapHash && <a className="link-chip" target="_blank" href={`${EXPLORER}/tx/${p.swapHash}`}>Swap ↗</a>}
          {p.payoutHash && <a className="link-chip" target="_blank" href={`${EXPLORER}/tx/${p.payoutHash}`}>Payout ↗</a>}
          {p.refundHash && <a className="link-chip" target="_blank" href={`${EXPLORER}/tx/${p.refundHash}`}>Refund ↗</a>}
        </div>
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-3.5 border-b border-line">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono text-[13px]">{v}</dd>
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
