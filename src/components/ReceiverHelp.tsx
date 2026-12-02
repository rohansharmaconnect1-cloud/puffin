"use client";
import { useState } from "react";

type Eth = { request: (a: { method: string; params?: unknown }) => Promise<unknown> };

// For the person who got paid: one tap adds the Celo network and the token to their wallet
// (MetaMask, Rabby and most browser wallets support this), so the money actually shows up.
// Without a browser wallet, it shows the token address to add by hand.
export function ReceiverHelp({ token, symbol, decimals, currency }: { token: string; symbol: string; decimals: number; currency: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "nowallet" | "error">("idle");
  const [copied, setCopied] = useState(false);

  async function addToWallet() {
    const eth = (window as unknown as { ethereum?: Eth }).ethereum;
    if (!eth) return setState("nowallet");
    setState("busy");
    try {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0xa4ec",
            chainName: "Celo",
            nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
            rpcUrls: ["https://forno.celo.org"],
            blockExplorerUrls: ["https://celoscan.io"],
          },
        ],
      });
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xa4ec" }] });
      await eth.request({ method: "wallet_watchAsset", params: { type: "ERC20", options: { address: token, symbol, decimals } } });
      setState("done");
    } catch {
      setState("error");
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(token).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="mt-8 rounded-[20px] bg-soft p-5">
      <div className="text-[15px] font-medium">Got paid? Here&apos;s how to see it</div>
      <p className="mt-1 text-[13px] text-muted leading-relaxed">
        The {currency} is already in your wallet on the Celo network. Some wallet apps only show it after you add the token.
      </p>
      <button type="button" onClick={addToWallet} disabled={state === "busy"} className="btn mt-4 h-11 w-full rounded-full text-[14px]">
        <span key={state} className="fade-in">
          {state === "busy" ? "Check your wallet…" : state === "done" ? `${symbol} added to your wallet ✓` : `Show ${symbol} in my wallet`}
        </span>
      </button>
      {(state === "nowallet" || state === "error") && (
        <p className="fade-in mt-3 text-[13px] text-muted">
          {state === "nowallet" ? "No browser wallet found here." : "Your wallet didn't add it."} In your wallet app, switch to the{" "}
          <b className="text-ink">Celo</b> network and add a custom token with this address:
        </p>
      )}
      <button
        type="button"
        onClick={copy}
        className="mt-3 w-full flex items-center justify-between gap-3 rounded-[14px] bg-white px-3.5 py-2.5 text-left shadow-[0_0_0_1px_var(--line)]"
      >
        <span className="font-mono text-[12px] truncate">{token}</span>
        <span key={String(copied)} className="fade-in shrink-0 text-[12px] text-puffin font-medium">{copied ? "Copied" : "Copy"}</span>
      </button>
      <p className="mt-3 text-[12px] text-muted">Works in MetaMask and Rabby. Exchange accounts (like Binance) can&apos;t receive this token.</p>
    </div>
  );
}
