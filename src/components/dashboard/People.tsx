"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isAddress } from "viem";
import { Flag } from "../Flag";
import { payHref, short } from "@/lib/format";

export type Person = { id: string; name: string; wallet: string; currency: string; code: string; iso: string };

const CURRENCIES = [
  { symbol: "wBRL", code: "BRL", iso: "br" },
  { symbol: "wMXN", code: "MXN", iso: "mx" },
  { symbol: "wARS", code: "ARS", iso: "ar" },
  { symbol: "wCOP", code: "COP", iso: "co" },
  { symbol: "cNGN", code: "NGN", iso: "ng" },
  { symbol: "IDRX", code: "IDR", iso: "id" },
];

const COLLAPSE_MS = 420; // matches .expand in globals.css

export function People({ initial }: { initial: Person[] }) {
  const [people, setPeople] = useState(initial);
  const [fresh, setFresh] = useState<string | null>(null); // just added: slides in
  const [leaving, setLeaving] = useState<string[]>([]); // being removed: collapses out
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [wallet, setWallet] = useState("");
  const [currency, setCurrency] = useState("wBRL");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!adding) return;
    const t = setTimeout(() => nameRef.current?.focus(), 120);
    return () => clearTimeout(t);
  }, [adding]);

  function close() {
    setAdding(false);
    // Clear the fields after the panel has folded away, so they don't blink empty mid-animation.
    setTimeout(() => {
      setName("");
      setWallet("");
      setCurrency("wBRL");
      setError("");
    }, COLLAPSE_MS);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Add their name.");
    if (!isAddress(wallet)) return setError("That wallet address doesn't look right.");
    setSaving(true);
    const res = await fetch("/api/recipients", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, wallet, currency }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(data.error ?? "Couldn't save. Try again.");
    const c = CURRENCIES.find((x) => x.symbol === data.currency)!;
    setFresh(data.id);
    setPeople((p) =>
      [...p, { id: data.id, name: data.name, wallet: data.wallet, currency: data.currency, code: c.code, iso: c.iso }].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    );
    close();
  }

  function remove(id: string) {
    setLeaving((l) => [...l, id]);
    setTimeout(() => {
      setPeople((p) => p.filter((x) => x.id !== id));
      setLeaving((l) => l.filter((x) => x !== id));
    }, COLLAPSE_MS);
    fetch(`/api/recipients?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
  }

  return (
    <section className="dash-card sq p-6" style={{ ["--r" as string]: "28px" }}>
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-medium tracking-[-0.02em]">Saved wallets</h2>
        <button
          onClick={() => (adding ? close() : setAdding(true))}
          aria-expanded={adding}
          className="h-8 pl-2 pr-3 -mr-2 rounded-full inline-flex items-center gap-1 text-[14px] text-puffin font-medium hover:bg-puffin-soft transition-colors duration-200"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="transition-transform duration-500 ease-[var(--ease)]"
            style={{ transform: adding ? "rotate(45deg)" : "none" }}
            aria-hidden
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span key={String(adding)} className="fade-in">{adding ? "Close" : "Add"}</span>
        </button>
      </div>

      {/* Add form: always mounted so it can fold open and shut */}
      <div className={`expand ${adding ? "open" : ""}`} inert={!adding}>
        <div className="min-h-0 overflow-hidden">
          <form onSubmit={save} className="pt-4 pb-1 flex flex-col gap-2">
            <label className="field block">
              <div className="field-label">Name</div>
              <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Maria" className="w-full bg-transparent outline-none text-[15px] placeholder:text-faint" />
            </label>
            <label className="field block">
              <div className="field-label">Wallet</div>
              <input value={wallet} onChange={(e) => setWallet(e.target.value.trim())} spellCheck={false} placeholder="0x…" className="w-full bg-transparent outline-none text-[14px] font-mono placeholder:text-faint" />
            </label>
            <div className="field">
              <div className="field-label">They receive</div>
              <div className="grid grid-cols-3 gap-1 mt-1">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.symbol}
                    type="button"
                    onClick={() => setCurrency(c.symbol)}
                    className={`h-9 rounded-full flex items-center justify-center gap-1.5 text-[13px] font-medium transition-[background,box-shadow] duration-200 ${
                      currency === c.symbol ? "bg-white shadow-[0_0_0_1.5px_var(--puffin)]" : "hover:bg-white/70"
                    }`}
                  >
                    <Flag iso={c.iso} size={16} /> {c.code}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="fade-in px-1 text-[13px] text-[#d14343]">{error}</p>}
            <button type="submit" disabled={saving} className="btn h-11 mt-1 rounded-full text-[14px]">
              {saving ? "Saving…" : "Save wallet"}
            </button>
          </form>
        </div>
      </div>

      {people.length === 0 && !adding ? (
        <p className="mt-6 text-[14px] text-muted">Save the wallets you pay often, then pay them again in one tap.</p>
      ) : (
        <ul className="mt-3 -mx-2">
          {people.map((p) => (
            <li key={p.id} className={`expand ${leaving.includes(p.id) ? "" : "open"} ${fresh === p.id ? "row-in" : ""}`}>
              <div className="min-h-0 overflow-hidden">
                <div className="group flex items-center gap-3 rounded-[16px] px-2 py-2.5 hover:bg-soft transition-colors duration-200">
                  <Flag iso={p.iso} size={32} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium truncate">{p.name}</div>
                    <div className="text-[12px] text-muted font-mono">
                      {short(p.wallet)} · {p.code}
                    </div>
                  </div>
                  <button
                    onClick={() => remove(p.id)}
                    aria-label={`Remove ${p.name}`}
                    className="size-8 rounded-full grid place-items-center text-faint opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-ink transition-opacity duration-200"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                  <Link href={payHref(p)} className="link-chip bg-white">
                    Pay
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
