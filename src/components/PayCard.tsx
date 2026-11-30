"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatUnits, isAddress, type Address } from "viem";
import { AnimatedNumber } from "./AnimatedNumber";
import { Flag } from "./Flag";
import { connect, ensureCelo, getProvider, publicClient, sendPayment, usdtBalance, type SiteConfig } from "@/lib/wallet";
import type { LocalSymbol } from "../../agent/constants";

type Quote = { status: "ok"; receive: number; rate: number; fee: number } | { status: string; reason?: string };
type Phase = "idle" | "wallet" | "confirming" | "converting" | "done" | "refunded" | "error";
type Result = {
  id: string;
  status: string;
  received?: string;
  payoutHash?: string;
  swapHash?: string;
  refundHash?: string;
  error?: string;
};

const fmt = (n: number, max = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: max === 0 ? 0 : 2, maximumFractionDigits: max });

export function PayCard() {
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [amount, setAmount] = useState("5");
  const [currency, setCurrency] = useState<LocalSymbol>("wBRL");
  const [recipient, setRecipient] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [account, setAccount] = useState<Address | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/config").then((r) => r.json()).then(setCfg).catch(() => {});
  }, []);

  // Live, debounced quote whenever the amount or currency changes.
  useEffect(() => {
    const usd = Number(amount);
    if (!(usd >= 1)) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/quote?amount=${usd}&currency=${currency}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then(setQuote)
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [amount, currency]);

  useEffect(() => {
    if (!cfg || !account) return;
    usdtBalance(cfg, account).then((b) => setBalance(Number(formatUnits(b, 6)))).catch(() => {});
  }, [cfg, account, phase]);

  const meta = cfg?.currencies.find((c) => c.symbol === currency);
  const decimals = meta?.currency === "IDR" ? 0 : 2;
  const usd = Number(amount);
  const ok = usd >= 1 && quote?.status === "ok" ? (quote as Extract<Quote, { status: "ok" }>) : null;
  const receiveText = ok ? fmt(ok.receive, decimals) : "0";

  const blocker = useMemo(() => {
    if (!cfg) return "Loading…";
    if (!getProvider()) return "no-wallet";
    if (!account) return null;
    if (!(usd >= cfg.min && usd <= cfg.max)) return `Send $${cfg.min}–$${cfg.max}`;
    if (quote && quote.status !== "ok") return `${meta?.currency} is unavailable right now`;
    if (!isAddress(recipient)) return "Enter their wallet address";
    if (recipient.toLowerCase() === account.toLowerCase()) return "Use someone else's address";
    if (balance !== null && balance < usd) return "Not enough USD₮";
    return null;
  }, [cfg, account, usd, quote, meta, recipient, balance]);

  async function onPrimary() {
    if (!cfg) return;
    setMessage("");
    try {
      if (!account) {
        setPhase("wallet");
        setAccount(await connect());
        setPhase("idle");
        return;
      }
      setPhase("wallet");
      await ensureCelo();
      const hash = await sendPayment({
        cfg,
        account,
        amountUsd: usd.toFixed(2),
        recipient: recipient as Address,
        currency,
      });
      setPhase("confirming");
      await publicClient.waitForTransactionReceipt({ hash });
      setPhase("converting");
      const res: Result = await fetch("/api/pay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ txHash: hash }),
      }).then((r) => r.json());
      setResult(res);
      if (res.status === "delivered") setPhase("done");
      else if (res.status === "refunded") setPhase("refunded");
      else {
        setPhase("error");
        setMessage(res.error ?? "Something went wrong");
      }
    } catch (e) {
      const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message;
      setPhase("error");
      setMessage(/reject|denied/i.test(msg) ? "You cancelled in your wallet" : msg);
    }
  }

  const busy = phase === "wallet" || phase === "confirming" || phase === "converting";
  const label =
    phase === "wallet"
      ? "Check your wallet"
      : phase === "confirming"
        ? "Sending dollars…"
        : phase === "converting"
          ? `Converting to ${meta?.currency}…`
          : !account
            ? "Connect wallet"
            : blocker ?? `Send $${fmt(usd)}`;

  if (phase === "done" && result && cfg) {
    return (
      <Shell>
        <div className="flex flex-col items-center text-center gap-3 py-6">
          <div className="sq grid place-items-center size-14 bg-puffin-soft text-puffin text-2xl" style={{ ["--r" as string]: "18px" }}>
            ✓
          </div>
          <p className="text-muted text-[15px]">Delivered to {short(recipient)}</p>
          <div className="text-[44px] leading-none font-medium tracking-[-0.045em]">
            <AnimatedNumber value={`${fmt(Number(result.received), decimals)} ${meta?.currency}`} />
          </div>
          <p className="text-muted text-[15px]">from ${fmt(usd)} · in seconds</p>
          <div className="flex gap-2 mt-4">
            <a className="link-chip" href={`/r/${result.id}`}>Receipt</a>
            <a className="link-chip" target="_blank" href={`${cfg.explorer}/tx/${result.payoutHash}`}>Celoscan ↗</a>
          </div>
        </div>
        <button className="btn-secondary" onClick={() => { setPhase("idle"); setResult(null); }}>
          Send another
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      {/* You send */}
      <div className="field" onClick={() => inputRef.current?.focus()}>
        <div className="field-label">You send</div>
        <div className="flex items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0 amount cursor-text">
            <span className={amount ? "" : "text-faint"}>$</span>
            <AnimatedNumber value={amount || "0"} className={amount ? "" : "text-faint"} />
            {focused && <span className="caret" />}
            <input
              ref={inputRef}
              inputMode="decimal"
              aria-label="Amount in US dollars"
              value={amount}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9.]/g, "");
                if (/^\d{0,4}(\.\d{0,2})?$/.test(v)) setAmount(v);
              }}
              className="absolute inset-0 opacity-0"
            />
          </div>
          <div className="pill shrink-0">
            <span className="size-6 rounded-full bg-[#26A17B] text-white text-[12px] grid place-items-center font-semibold">₮</span>
            USD₮
          </div>
        </div>
        {account && balance !== null && (
          <div className="field-foot">
            Balance ${fmt(balance)}
          </div>
        )}
      </div>

      <div className="relative h-2">
        <div className="swap-dot"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg></div>
      </div>

      {/* They receive */}
      <div className="field">
        <div className="field-label">They receive</div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0 amount truncate">
            <AnimatedNumber value={receiveText} className={ok ? "" : "text-faint"} />
          </div>
          <div className="relative shrink-0">
            <button className="pill" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="listbox">
              <Flag iso={meta?.iso} size={22} />
              {meta?.currency ?? "BRL"}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="text-faint"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {menuOpen && cfg && (
              <div className="menu sq" style={{ ["--r" as string]: "20px" }} role="listbox">
                {cfg.currencies.map((c) => (
                  <button
                    key={c.symbol}
                    role="option"
                    aria-selected={c.symbol === currency}
                    className="menu-item"
                    onClick={() => {
                      setCurrency(c.symbol);
                      setMenuOpen(false);
                    }}
                  >
                    <Flag iso={c.iso} size={22} />
                    <span className="flex-1 text-left">{c.country}</span>
                    <span className="text-muted font-mono text-[12px]">{c.currency}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="field-foot">
          {ok ? (
            <>
              {"1 USD = "}
              <AnimatedNumber value={fmt(ok.rate, ok.rate > 100 ? 0 : 4)} />
              {` ${meta?.currency} · fee $`}
              <AnimatedNumber value={ok.fee.toFixed(3)} />
            </>
          ) : quote && quote.status !== "ok" && usd >= 1 ? (
            <span>{meta?.currency} is unavailable right now. Try again in a few minutes.</span>
          ) : (
            <span>Live exchange rate</span>
          )}
        </div>
      </div>

      {/* To */}
      <label className="field block mt-2">
        <div className="field-label">To</div>
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value.trim())}
          placeholder="Their Celo wallet address (0x…)"
          spellCheck={false}
          className="w-full bg-transparent outline-none text-[16px] font-mono placeholder:text-faint"
        />
      </label>

      {blocker === "no-wallet" ? (
        <a className="btn btn-primary mt-3" href="https://rabby.io" target="_blank">
          Get a wallet to send
        </a>
      ) : (
        <button
          className="btn btn-primary mt-3"
          disabled={busy || (!!account && !!blocker)}
          onClick={onPrimary}
        >
          {busy && <span className="spinner" />}
          <span key={label} className="fade-in">{label}</span>
        </button>
      )}

      {(phase === "error" || phase === "refunded") && (
        <p className="mt-3 text-center text-[14px] text-muted fade-in">
          {phase === "refunded" ? "We couldn't complete this one, so your dollars were sent back." : message}
        </p>
      )}
      {account && (
        <p className="mt-3 text-center text-[12px] text-faint">
          {short(account)} · Celo
        </p>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sq card-shadow bg-white p-2.5 w-full max-w-[440px] text-left" style={{ ["--r" as string]: "32px" }}>
      {children}
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
