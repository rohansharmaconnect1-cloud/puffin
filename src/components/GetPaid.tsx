"use client";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { isAddress } from "viem";
import { Flag } from "./Flag";
import { connect, getProvider } from "@/lib/wallet";

const CURRENCIES = [
  { code: "BRL", country: "Brazil", iso: "br" },
  { code: "MXN", country: "Mexico", iso: "mx" },
  { code: "ARS", country: "Argentina", iso: "ar" },
  { code: "COP", country: "Colombia", iso: "co" },
  { code: "NGN", country: "Nigeria", iso: "ng" },
  { code: "IDR", country: "Indonesia", iso: "id" },
];

export function GetPaid() {
  const [wallet, setWallet] = useState("");
  const [code, setCode] = useState("BRL");
  const [amount, setAmount] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);

  const valid = isAddress(wallet);
  const amt = Number(amount);
  const link = useMemo(() => {
    if (!valid) return "";
    const origin = window.location.origin;
    const p = new URLSearchParams({ to: wallet, c: code });
    if (amt >= 1 && amt <= 25) p.set("a", String(amt));
    return `${origin}/?${p.toString()}#send`;
  }, [valid, wallet, code, amt]);

  useEffect(() => {
    if (!link) return;
    QRCode.toString(link, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0a0a0b", light: "#00000000" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [link]);

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-6 w-full max-w-[880px]">
      {/* Form */}
      <div className="sq card-shadow bg-white p-2.5" style={{ ["--r" as string]: "32px" }}>
        <label className="field block">
          <div className="field-label flex items-center justify-between">
            Your Celo wallet
            {getProvider() && (
              <button type="button" className="text-puffin" onClick={async () => setWallet(await connect())}>
                Use my wallet
              </button>
            )}
          </div>
          <input
            value={wallet}
            onChange={(e) => setWallet(e.target.value.trim())}
            placeholder="0x…"
            spellCheck={false}
            className="w-full bg-transparent outline-none text-[16px] font-mono placeholder:text-faint"
          />
        </label>

        <div className="field mt-2">
          <div className="field-label">You want to receive</div>
          <div className="grid grid-cols-3 gap-1.5 mt-1">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCode(c.code)}
                className={`h-11 rounded-full flex items-center justify-center gap-2 text-[14px] font-medium transition-[background,box-shadow] duration-200 ${
                  code === c.code ? "bg-white shadow-[0_0_0_1.5px_var(--puffin)]" : "hover:bg-white/70"
                }`}
              >
                <Flag iso={c.iso} size={18} /> {c.code}
              </button>
            ))}
          </div>
        </div>

        <label className="field block mt-2">
          <div className="field-label">Amount in dollars (optional)</div>
          <input
            value={amount}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.]/g, "");
              if (/^\d{0,2}(\.\d{0,2})?$/.test(v)) setAmount(v);
            }}
            inputMode="decimal"
            placeholder="Let them choose"
            className="w-full bg-transparent outline-none text-[16px] placeholder:text-faint"
          />
        </label>
        <p className="px-3 pt-3 pb-1 text-[13px] text-muted">Amounts between $1 and $25. Leave it empty to let the sender pick.</p>
      </div>

      {/* Link + QR */}
      <div className="sq card-shadow bg-white p-6 flex flex-col items-center text-center" style={{ ["--r" as string]: "32px" }}>
        <div className="sq size-[220px] bg-soft grid place-items-center" style={{ ["--r" as string]: "24px" }}>
          {link && qr ? (
            <div key={link} className="fade-in size-[176px] [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
          ) : (
            <span className="text-[14px] text-faint px-8">Enter your wallet to make your QR code</span>
          )}
        </div>
        <div className="mt-5 text-[15px] font-medium">
          {valid ? `Pay me in ${code}${amt >= 1 && amt <= 25 ? ` · $${amt}` : ""}` : "Your payment link"}
        </div>
        <div className="mt-1 w-full truncate font-mono text-[12px] text-muted">{link || "—"}</div>
        <div className="mt-5 grid grid-cols-2 gap-2 w-full">
          <button className="btn h-11 rounded-full text-[14px] disabled:opacity-40" disabled={!link} onClick={copy}>
            <span key={String(copied)} className="fade-in">{copied ? "Copied" : "Copy link"}</span>
          </button>
          <a
            className={`h-11 rounded-full text-[14px] font-medium grid place-items-center bg-soft ${link ? "" : "pointer-events-none opacity-40"}`}
            href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}
            download="puffin-qr.svg"
          >
            Save QR
          </a>
        </div>
      </div>
    </div>
  );
}
