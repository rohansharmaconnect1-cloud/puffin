"use client";
// Batch payouts: paste a list, see what each person gets, sign once, Puffin pays everyone.
import { useEffect, useMemo, useRef, useState } from "react";
import { formatUnits, type Address } from "viem";
import { Flag } from "../Flag";
import { checkRows, MAX_ROWS, parseCsv, totalUnits } from "@/lib/batch";
import { local, short, usd as fmtUsd } from "@/lib/format";
import { canConnect, connect, ensureCelo, signingUnsupported, signPermit, usdtBalance, type SiteConfig } from "@/lib/wallet";

type Saved = { name: string; wallet: string; code: string };
type Quote = { status: string; receive?: number };
type Paid = { id: string; status: string; recipient: string; currency: string; amountUsd: string; received?: string; error?: string };
type Phase = "idle" | "wallet" | "paying" | "done" | "error";

// Clearly fake wallets (one repeated digit) so the sample can be previewed but never sent.
const SAMPLE = `name, wallet, currency, amount
Lucas (sample), 0x1111111111111111111111111111111111111111, BRL, 12
Valentina (sample), 0x2222222222222222222222222222222222222222, COP, 8
Chidi (sample), 0x3333333333333333333333333333333333333333, NGN, 10`;
const isSample = (a: string) => /^0x(.)\1{39}$/i.test(a);

export function Batch({ saved }: { saved: Saved[] }) {
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [text, setText] = useState("");
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [account, setAccount] = useState<Address | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState<Paid[]>([]);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((d) => Array.isArray(d?.currencies) && setCfg(d))
      .catch(() => {});
  }, []);

  const { rows, errors } = useMemo(() => parseCsv(text), [text]);
  const sample = rows.some((r) => isSample(r.recipient));
  const total = rows.length ? totalUnits(rows) : 0n;
  const ruleError = cfg && rows.length ? checkRows(rows, { min: cfg.min, max: cfg.max, owner: account ?? "", agent: cfg.agent }) : null;
  const qKey = (r: { currency: string; usd: string }) => `${r.currency}:${r.usd}`;
  const meta = (sym: string) => cfg?.currencies.find((c) => c.symbol === sym);

  // Live price for each row, debounced; identical rows share one request.
  const asked = useRef(new Set<string>());
  useEffect(() => {
    const t = setTimeout(() => {
      for (const k of new Set(rows.map(qKey))) {
        if (asked.current.has(k)) continue;
        asked.current.add(k);
        const [currency, amount] = k.split(":");
        fetch(`/api/quote?amount=${amount}&currency=${currency}`)
          .then((r) => r.json())
          .then((q: Quote) => setQuotes((all) => ({ ...all, [k]: q })))
          .catch(() => {});
      }
    }, 300);
    return () => clearTimeout(t);
  }, [rows]);

  useEffect(() => {
    if (cfg && account) usdtBalance(cfg, account).then(setBalance).catch(() => {});
  }, [cfg, account, phase]);

  const down = rows.find((r) => quotes[qKey(r)] && quotes[qKey(r)].status !== "ok");
  const blocker = !rows.length
    ? "Add people to pay"
    : errors.length
      ? "Fix the lines above"
      : ruleError
        ? ruleError
        : sample
          ? "Sample data can't be sent"
          : down
            ? `${meta(down.currency)?.currency} is unavailable right now`
            : account && balance !== null && balance < total
              ? "Not enough USD₮ in this wallet"
              : null;

  async function pay() {
    if (!cfg) return;
    setMessage("");
    try {
      setPhase("wallet");
      if (!account) {
        setAccount(await connect());
        setPhase("idle");
        return;
      }
      await ensureCelo();
      const permit = await signPermit({ cfg, account, amountUsd: formatUnits(total, 6) });
      setPhase("paying");
      const res = await fetch("/api/pay-signed", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ owner: account, rows: rows.map(({ recipient, currency, usd }) => ({ recipient, currency, usd })), ...permit }),
      }).then((r) => r.json());
      if (!Array.isArray(res.payments)) throw new Error(res.error ?? "Something went wrong");
      setPaid(res.payments);
      setPhase("done");
    } catch (e) {
      const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message;
      setPhase("error");
      setMessage(
        /reject|denied/i.test(msg)
          ? "You cancelled in your wallet"
          : signingUnsupported(e)
            ? "This wallet can't sign a batch approval. Send one at a time from the Send page instead."
            : msg,
      );
    }
  }

  if (phase === "done") {
    const sent = paid.filter((p) => p.status === "delivered").length;
    return (
      <section className="dash-card sq p-6 max-w-[720px]" style={{ ["--r" as string]: "28px" }}>
        <h2 className="text-[20px] font-medium tracking-[-0.02em]">
          Paid {sent} of {paid.length} {paid.length === 1 ? "person" : "people"}
        </h2>
        {sent < paid.length && <p className="mt-1 text-[14px] text-muted">Anyone we couldn&apos;t pay had their dollars sent back to you.</p>}
        <ul className="mt-4 border-t border-line">
          {paid.map((p, i) => {
            const m = meta(p.currency);
            return (
              <li key={p.id} className="flex items-center gap-3 py-3 border-b border-line">
                <Flag iso={m?.iso} size={28} />
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-medium truncate">{rows[i]?.name ?? short(p.recipient)}</div>
                  <div className="text-[12px] text-muted font-mono">{short(p.recipient)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-medium">
                    {p.status === "delivered" && p.received ? local(Number(p.received), m?.currency ?? "") : p.status === "refunded" ? "Refunded" : "Failed"}
                  </div>
                  <div className="text-[12px] text-muted">from {fmtUsd(Number(p.amountUsd))}</div>
                </div>
                <a className="link-chip" href={`/r/${p.id}`}>Receipt</a>
              </li>
            );
          })}
        </ul>
        <button className="btn btn-secondary mt-5" onClick={() => { setPhase("idle"); setPaid([]); setText(""); }}>
          Start a new batch
        </button>
      </section>
    );
  }

  const busy = phase === "wallet" || phase === "paying";
  const noWallet = !!cfg && !canConnect(); // checked after config loads, so the server render matches
  const label =
    phase === "wallet"
      ? "Check your wallet"
      : phase === "paying"
        ? `Paying ${rows.length} people… about ${rows.length * 15} seconds`
        : !account
          ? "Connect wallet"
          : blocker ?? `Sign once and pay ${fmtUsd(Number(formatUnits(total, 6)))}`;

  return (
    <div className="grid xl:grid-cols-[1fr_380px] gap-6 items-start">
      <section className="dash-card sq p-6" style={{ ["--r" as string]: "28px" }}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-medium tracking-[-0.02em]">Who are you paying?</h2>
          <div className="flex gap-2">
            {saved.length > 0 && (
              <button
                type="button"
                className="link-chip"
                onClick={() => setText(saved.slice(0, MAX_ROWS).map((p) => `${p.name}, ${p.wallet}, ${p.code}, 5`).join("\n"))}
              >
                Use saved people
              </button>
            )}
            <button type="button" className="link-chip" onClick={() => setText(SAMPLE)}>Try sample</button>
          </div>
        </div>
        <p className="mt-1 text-[13px] text-muted">
          One person per line: name, wallet, currency, dollars. Up to {MAX_ROWS} people, ${cfg?.min ?? 1}–${cfg?.max ?? 25} each.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={busy}
          spellCheck={false}
          rows={6}
          aria-label="People to pay, one per line"
          placeholder={"Ana, 0x…, BRL, 10\nMateo, 0x…, COP, 5"}
          className="mt-4 w-full rounded-[18px] bg-soft p-4 font-mono text-[13px] leading-6 outline-none focus:ring-2 focus:ring-puffin/30 resize-y"
        />
        {errors.length > 0 && (
          <ul className="mt-3 text-[13px] text-[#c2410c] space-y-1">
            {errors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}
        {sample && (
          <p className="mt-3 text-[13px] text-muted">
            This is sample data with made-up wallets, for preview only. Replace it with real wallets to send.
          </p>
        )}
      </section>

      <section className="dash-card sq p-6" style={{ ["--r" as string]: "28px" }}>
        <h2 className="text-[17px] font-medium tracking-[-0.02em]">Review</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-[14px] text-muted">Each person and what they get will show up here.</p>
        ) : (
          <ul className="mt-3 border-t border-line">
            {rows.map((r, i) => {
              const m = meta(r.currency);
              const q = quotes[qKey(r)];
              return (
                <li key={i} className="flex items-center gap-3 py-2.5 border-b border-line">
                  <Flag iso={m?.iso} size={26} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium truncate">{r.name ?? short(r.recipient)}</div>
                    <div className="text-[12px] text-muted">{fmtUsd(Number(r.usd))}</div>
                  </div>
                  <div className="text-[14px] text-right">
                    {!q ? <span className="text-faint">…</span> : q.status === "ok" && q.receive ? local(q.receive, m?.currency ?? "") : <span className="text-muted">Unavailable</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-[14px] text-muted">Total</span>
          <span className="text-[24px] font-medium tracking-[-0.03em]">{fmtUsd(Number(formatUnits(total, 6)))}</span>
        </div>
        <p className="text-[12px] text-muted text-right">No CELO needed. Puffin covers the network fee.</p>

        {!account && noWallet ? (
          <a className="btn btn-primary mt-4" href="https://rabby.io" target="_blank">Get a wallet to send</a>
        ) : (
          <button className="btn btn-primary mt-4" disabled={busy || !cfg || (!!account && !!blocker)} onClick={pay}>
            {busy && <span className="spinner" />}
            <span key={label} className="fade-in">{label}</span>
          </button>
        )}
        {message && <p className="mt-3 text-center text-[14px] text-muted fade-in">{message}</p>}
        {account && <p className="mt-3 text-center text-[12px] text-faint">{short(account)} · Celo</p>}
      </section>
    </div>
  );
}
