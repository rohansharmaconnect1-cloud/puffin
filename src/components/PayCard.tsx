"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatUnits, isAddress, type Address } from "viem";
import { AnimatedNumber } from "./AnimatedNumber";
import { Flag } from "./Flag";
import { local } from "@/lib/format";
import { canConnect, connect, ensureCelo, publicClient, sendPayment, signingUnsupported, signPermit, usdtBalance, type SiteConfig } from "@/lib/wallet";
import { TOKENS, type LocalSymbol } from "../../agent/constants";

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

// `name` is set when the recipient is one of the account's saved wallets.
// `requested` is an amount in the recipient's own currency, from a Get paid link.
export type PayPrefill = {
  to?: string;
  currency?: LocalSymbol;
  amount?: string;
  requested?: string;
  demo?: boolean;
  name?: string;
};

// Sample result for previewing the success screen (?demo=success). Nothing real.
const DEMO_RESULT: Result = { id: "demo", status: "delivered", received: "27.98" };

// `wide`: the landing page version, with the fields side by side from tablet width up (.pay-wide in globals.css).
export function PayCard({ prefill = {}, wide = false }: { prefill?: PayPrefill; wide?: boolean }) {
  const [cfg, setCfg] = useState<SiteConfig | null>(null);
  const [cfgDown, setCfgDown] = useState(false);
  const [amount, setAmount] = useState(prefill.amount ?? "5");
  const [currency, setCurrency] = useState<LocalSymbol>(prefill.currency ?? "wBRL");
  const [recipient, setRecipient] = useState(prefill.to ?? (prefill.demo ? "0x7a2Fd1c4B9e3A6d8E0f2C5b7A9D1e3F5c7B9d4E2" : ""));
  const [quote, setQuote] = useState<Quote | null>(null);
  const [account, setAccount] = useState<Address | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>(prefill.demo ? "done" : "idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Result | null>(prefill.demo ? DEMO_RESULT : null);
  const linked = !!prefill.to;
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Which address we checked, and whether it turned out to be a contract (not a personal wallet).
  const [checked, setChecked] = useState<{ address: string; contract: boolean } | null>(null);

  useEffect(() => {
    if (!isAddress(recipient)) return;
    let live = true;
    publicClient
      .getCode({ address: recipient as Address })
      .then((code) => live && setChecked({ address: recipient, contract: !!code && code !== "0x" }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [recipient]);
  const isContract = checked?.address === recipient && checked.contract;
  // A Get paid link can ask for an amount in the recipient's currency. We turn it into dollars
  // at today's rate, and keep saying what they asked for until the sender changes something.
  const [asked, setAsked] = useState(prefill.requested ?? null);
  const [askedNoRate, setAskedNoRate] = useState(false);

  useEffect(() => {
    if (!prefill.requested || !prefill.currency) return;
    const want = Number(prefill.requested);
    fetch("/api/rates")
      .then((r) => r.json())
      .then((rows: { symbol: string; rate: number | null }[]) => {
        const rate = rows.find((x) => x.symbol === prefill.currency)?.rate;
        if (!rate) return setAskedNoRate(true);
        // Round up to the cent, plus a hair for the 0.02% fee, so they get at least what they asked for.
        setAmount(String(Math.ceil((want / rate) * 1.0003 * 100) / 100));
      })
      .catch(() => setAskedNoRate(true));
  }, [prefill.requested, prefill.currency]);

  useEffect(() => {
    // Only accept a real config. If the server isn't set up (or is down), keep the box usable and say so
    // instead of crashing the page.
    fetch("/api/config")
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (r.ok && data && Array.isArray(data.currencies)) setCfg(data);
        else setCfgDown(true);
      })
      .catch(() => setCfgDown(true));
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

  // Read straight from the token list, so labels never depend on /api/config having loaded.
  const meta = TOKENS[currency];
  const decimals = meta?.currency === "IDR" ? 0 : 2;
  const usd = Number(amount);
  const ok = usd >= 1 && quote?.status === "ok" ? (quote as Extract<Quote, { status: "ok" }>) : null;
  const receiveText = ok ? fmt(ok.receive, decimals) : "0";
  const min = cfg?.min ?? 1;
  const max = cfg?.max ?? 25;
  // Typed something outside the allowed range: the field turns red and sending is blocked.
  const outOfRange = amount !== "" && !(usd >= min && usd <= max);

  const blocker = useMemo(() => {
    if (!cfg) return cfgDown ? "Sending is paused right now" : "Loading…";
    if (outOfRange) return `Enter $${min} to $${max}`;
    if (!canConnect()) return "no-wallet";
    if (!account) return null;
    if (!(usd >= cfg.min && usd <= cfg.max)) return `Send $${cfg.min}–$${cfg.max}`;
    if (quote && quote.status !== "ok") return `${meta?.currency} is unavailable right now`;
    if (!isAddress(recipient)) return "Enter their wallet address";
    if (recipient.toLowerCase() === account.toLowerCase()) return "Use someone else's address";
    if (balance !== null && balance < usd) return "Not enough USD₮";
    return null;
  }, [cfg, cfgDown, outOfRange, min, max, account, usd, quote, meta, recipient, balance]);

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
      let res: Result;
      try {
        // Gasless by default: sign a permit (free, no CELO), the agent pays the network fee.
        const permit = await signPermit({ cfg, account, amountUsd: usd.toFixed(2) });
        setPhase("converting");
        res = await fetch("/api/pay-signed", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ owner: account, recipient, currency, ...permit }),
        }).then((r) => r.json());
      } catch (e) {
        // Wallets that can't sign permits fall back to sending the USD₮ transfer themselves.
        if (!signingUnsupported(e)) throw e;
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
        res = await fetch("/api/pay", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ txHash: hash }),
        }).then((r) => r.json());
      }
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
          : outOfRange
            ? `Enter $${min} to $${max}`
            : cfgDown
              ? "Sending is paused right now"
              : !account
              ? "Connect wallet"
              : blocker ?? `Send $${fmt(usd)}`;

  if (phase === "done" && result && cfg) {
    return (
      <Shell wide={wide}>
        <div className="flex flex-col items-center text-center py-7">
          <svg className="success-mark" width="72" height="72" viewBox="0 0 72 72" aria-hidden>
            <circle className="success-ring" cx="36" cy="36" r="33" />
            <path className="success-check" d="M23 37.5l9 9 17-19" />
          </svg>
          <p className="success-line mt-5 text-muted text-[15px]" style={{ animationDelay: "260ms" }}>
            Delivered to {short(recipient)}
          </p>
          <div className="success-line mt-2 flex items-center gap-3" style={{ animationDelay: "340ms" }}>
            <span className="text-[44px] leading-none font-medium tracking-[-0.045em]">
              <AnimatedNumber value={`${fmt(Number(result.received), decimals)} ${meta?.currency}`} />
            </span>
            <Flag iso={meta?.iso} size={26} />
          </div>
          <p className="success-line mt-2 text-muted text-[15px]" style={{ animationDelay: "420ms" }}>
            from ${fmt(usd)}
          </p>
          <div className="success-line flex gap-2 mt-6" style={{ animationDelay: "500ms" }}>
            <a className="link-chip" href={`/r/${result.id}`}>Receipt</a>
            <ShareReceipt id={result.id} />
          </div>
          {/* Every step is public: the sender's payment, the conversion and the payout. */}
          {result.id.startsWith("0x") && (
            <div className="success-line mt-5 w-full max-w-[300px] text-left text-[13px] border-t border-line" style={{ animationDelay: "580ms" }}>
              {[
                ["Your payment", result.id],
                ["Conversion", result.swapHash],
                ["Payout", result.payoutHash],
              ].map(([label, hash]) =>
                hash ? (
                  <a
                    key={label}
                    href={`${cfg.explorer}/tx/${hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between py-2 border-b border-line text-muted hover:text-ink transition-colors duration-200"
                  >
                    <span>{label}</span>
                    <span className="font-mono text-[12px]">
                      {hash.slice(0, 6)}…{hash.slice(-4)} ↗
                    </span>
                  </a>
                ) : null,
              )}
            </div>
          )}
        </div>
        <button className="btn-secondary" onClick={() => { setPhase("idle"); setResult(null); }}>
          Send another
        </button>
      </Shell>
    );
  }

  return (
    <Shell wide={wide}>
      <div className="pay-amounts">
      {/* You send */}
      <div className={`field ${outOfRange ? "field-error" : ""}`} onClick={() => inputRef.current?.focus()}>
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
                if (/^\d{0,4}(\.\d{0,2})?$/.test(v)) {
                  setAmount(v);
                  setAsked(null);
                }
              }}
              className="absolute inset-0 opacity-0"
            />
          </div>
          <div className="pill shrink-0">
            <span className="size-6 rounded-full bg-[#26A17B] text-white text-[12px] grid place-items-center font-medium">₮</span>
            USD₮
          </div>
        </div>
        {outOfRange ? (
          <div className="field-foot text-[#d14343] fade-in">
            {usd < min ? `The minimum is $${min}` : `The most you can send right now is $${max}`}
          </div>
        ) : asked ? (
          <div className="field-foot fade-in">
            They asked for {local(Number(asked), meta?.currency ?? "")}
            {askedNoRate && " · live rate unavailable, enter the dollars yourself"}
          </div>
        ) : (
          account &&
          balance !== null && <div className="field-foot">Balance ${fmt(balance)}</div>
        )}
      </div>

      <div className="pay-swap relative h-2">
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
                      setAsked(null);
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
      </div>

      <div className="pay-to">
      {/* To */}
      <label className="field block mt-2">
        <div className="field-label flex items-center justify-between">
          To
          {linked && (
            <span className="inline-flex items-center gap-1.5 text-puffin">
              <span className="size-1.5 rounded-full bg-puffin" /> {prefill.name ? `Paying ${prefill.name}` : "From their payment link"}
            </span>
          )}
        </div>
        <input
          value={recipient}
          onChange={(e) => setRecipient(e.target.value.trim())}
          placeholder="Their Celo wallet address (0x…)"
          spellCheck={false}
          className="w-full bg-transparent outline-none text-[16px] font-mono placeholder:text-faint"
        />
        {isAddress(recipient) && (
          <div key={String(isContract)} className={`field-foot fade-in ${isContract ? "text-[#c08a2b]" : ""}`}>
            {isContract
              ? "This looks like a contract, not a personal wallet. Double-check it's theirs."
              : "Use their own Celo wallet (MetaMask, Rabby, Valora), not an exchange address."}
          </div>
        )}
      </label>

      {blocker === "no-wallet" ? (
        <a className="btn btn-primary mt-3" href="https://rabby.io" target="_blank">
          Get a wallet to send
        </a>
      ) : (
        <button
          className="btn btn-primary mt-3"
          disabled={busy || outOfRange || !cfg || (!!account && !!blocker)}
          onClick={onPrimary}
        >
          {busy && <span className="spinner" />}
          <span key={label} className="fade-in">{label}</span>
        </button>
      )}
      </div>

      {phase === "idle" && cfg && (
        <p className="mt-2.5 text-center text-[12px] text-muted">No CELO needed. Puffin covers the network fee.</p>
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

function Shell({ children, wide }: { children: React.ReactNode; wide: boolean }) {
  return (
    <div className={`sq card-shadow bg-white text-ink p-2.5 w-full text-left ${wide ? "pay-wide max-w-[920px]" : "max-w-[440px]"}`} style={{ ["--r" as string]: "32px" }}>
      {children}
    </div>
  );
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Share the public receipt: the phone's share sheet where available, otherwise copy the link.
function ShareReceipt({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}/r/${id}`;
    const text = "I just sent money abroad with Puffin. Here's the receipt:";
    if (navigator.share) {
      await navigator.share({ title: "Puffin receipt", text, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }
  return (
    <button type="button" className="link-chip" onClick={share}>
      <span key={String(copied)} className="fade-in">{copied ? "Link copied" : "Share receipt"}</span>
    </button>
  );
}
