import { notFound } from "next/navigation";
import { EXPLORER, TOKENS, type LocalSymbol } from "../../../../agent/constants";
import { getPayment } from "@/lib/store";

export default async function Receipt({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const p = getPayment(id);
  if (!p) notFound();
  const t = TOKENS[p.currency as LocalSymbol];
  const received = p.received ? Number(p.received).toLocaleString("en-US", { maximumFractionDigits: t.currency === "IDR" ? 0 : 2 }) : "—";

  return (
    <main className="min-h-dvh grid place-items-center px-5 py-16 bg-soft">
      <div className="sq bg-white card-shadow w-full max-w-[440px] p-8" style={{ ["--r" as string]: "32px" }}>
        <a href="/" className="flex items-center gap-1.5 text-[20px] font-semibold tracking-[-0.04em]">
          puffin<span className="size-1.5 rounded-full bg-puffin translate-y-1.5" />
        </a>
        <p className="mt-8 font-mono text-[12px] uppercase tracking-wider text-muted">Receipt · {p.status}</p>
        <div className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em]">
          {received} {t.currency}
        </div>
        <p className="mt-2 text-muted">
          from ${Number(p.amountUsd).toFixed(2)} · {t.flag} {t.country}
        </p>
        <dl className="mt-8 divide-y divide-line border-y border-line text-[14px]">
          <Row k="From" v={short(p.payer)} />
          <Row k="To" v={short(p.recipient)} />
          <Row k="Date" v={new Date(p.createdAt).toLocaleString("en-US")} />
        </dl>
        <div className="mt-6 flex flex-wrap gap-2 font-mono text-[12px] uppercase">
          <a className="chip" target="_blank" href={`${EXPLORER}/tx/${p.id}`}>Payment ↗</a>
          {p.swapHash && <a className="chip" target="_blank" href={`${EXPLORER}/tx/${p.swapHash}`}>Swap ↗</a>}
          {p.payoutHash && <a className="chip" target="_blank" href={`${EXPLORER}/tx/${p.payoutHash}`}>Payout ↗</a>}
          {p.refundHash && <a className="chip" target="_blank" href={`${EXPLORER}/tx/${p.refundHash}`}>Refund ↗</a>}
        </div>
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between py-3">
      <dt className="text-muted">{k}</dt>
      <dd className="font-mono">{v}</dd>
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
