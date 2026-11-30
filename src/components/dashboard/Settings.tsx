"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isAddress } from "viem";
import type { Profile } from "@/lib/auth";
import { COUNTRIES } from "@/lib/countries";
import { Flag } from "../Flag";
import { Avatar } from "./Avatar";

// Crop the middle square of a photo and shrink it to 256px JPEG, all in the browser.
async function toAvatarJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}

// Always in the page so it can ease in and out with CSS (.modal in globals.css).
// `session` changes every time it opens, which gives the form fresh values each time.
export function Settings({ open, session, onClose, profile }: { open: boolean; session: number; onClose: () => void; profile: Profile }) {
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`modal ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label="Settings" inert={!open}>
      <div className="scrim" onClick={onClose} />
      <div className="sheet sq relative w-full max-w-[480px] max-h-[calc(100dvh-32px)] overflow-y-auto bg-white" style={{ ["--r" as string]: "28px" }}>
        <Body key={session} profile={profile} onClose={onClose} onSaved={() => router.refresh()} />
      </div>
    </div>
  );
}

function Body({ profile, onClose, onSaved }: { profile: Profile; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState(profile);
  const [name, setName] = useState(profile.name);
  const [country, setCountry] = useState(profile.country);
  const [wallet, setWallet] = useState(profile.wallet);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = name !== p.name || country !== p.country || wallet !== p.wallet;

  async function call(url: string, init: RequestInit, okText: string) {
    setBusy(true);
    setStatus(null);
    const res = await fetch(url, { headers: { "content-type": "application/json" }, ...init }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setStatus({ kind: "err", text: data?.error ?? "Couldn't save. Try again." });
      return false;
    }
    if (data?.email) setP(data);
    setStatus({ kind: "ok", text: okText });
    onSaved();
    return true;
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setStatus({ kind: "err", text: "Pick a photo file." });
    try {
      const image = await toAvatarJpeg(file);
      await call("/api/account/avatar", { method: "POST", body: JSON.stringify({ image }) }, "Photo updated");
    } catch {
      setStatus({ kind: "err", text: "That photo couldn't be read. Try a JPG or PNG." });
    }
  }

  return (
    <div className="p-6 sm:p-7">
      <div className="flex items-center justify-between">
        <h2 className="title text-[24px]">Settings</h2>
        <button onClick={onClose} aria-label="Close settings" className="size-9 -mr-2 rounded-full grid place-items-center text-muted hover:text-ink hover:bg-soft transition-colors duration-200">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      {/* Profile */}
      <div className="mt-6 flex items-center gap-4">
        <Avatar name={name || p.name} src={p.avatarUrl} country={country} size={72} />
        <div className="flex flex-col items-start gap-1.5">
          <button onClick={() => fileRef.current?.click()} disabled={busy} className="link-chip">
            {p.avatarUrl ? "Change photo" : "Upload photo"}
          </button>
          {p.avatarUrl && (
            <button onClick={() => call("/api/account/avatar", { method: "DELETE" }, "Photo removed")} disabled={busy} className="text-[13px] text-muted hover:text-ink px-1">
              Remove photo
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhoto} />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <label className="field block">
          <div className="field-label">Name</div>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} className="w-full bg-transparent outline-none text-[15px]" />
        </label>
        <label className="field block">
          <div className="field-label">Country</div>
          <div className="flex items-center gap-2">
            {country && <Flag iso={country} size={18} />}
            <select value={country} onChange={(e) => setCountry(e.target.value)} className="flex-1 bg-transparent outline-none text-[15px] appearance-none cursor-pointer">
              <option value="">Not set</option>
              {COUNTRIES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c.name}
                </option>
              ))}
            </select>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="text-faint"><path d="M6 9l6 6 6-6" /></svg>
          </div>
        </label>
        <label className="field block">
          <div className="field-label">Your wallet</div>
          <input value={wallet} onChange={(e) => setWallet(e.target.value.trim())} spellCheck={false} placeholder="0x…" className="w-full bg-transparent outline-none text-[14px] font-mono placeholder:text-faint" />
          <div className="field-foot">Payments sent from this wallet show up in your dashboard.</div>
        </label>
        <div className="field">
          <div className="field-label">Email</div>
          <div className="text-[15px] text-muted">{p.email}</div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 min-h-11">
        <span key={status?.text} className={`fade-in text-[13px] ${status?.kind === "err" ? "text-[#d14343]" : "text-muted"}`}>
          {status?.text ?? (p.test ? "Test account · sample data" : "")}
        </span>
        <button
          disabled={!dirty || busy || (!!wallet && !isAddress(wallet))}
          onClick={() => call("/api/account", { method: "PATCH", body: JSON.stringify({ name, country, wallet }) }, "Saved")}
          className="btn h-11 px-6 rounded-full text-[14px] disabled:bg-soft disabled:text-muted"
        >
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>

      <Password />
    </div>
  );
}

// Folds open so the main settings stay calm.
function Password() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ current, next }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ kind: "err", text: data?.error ?? "Couldn't change it. Try again." });
    setMsg({ kind: "ok", text: "Password changed" });
    setCurrent("");
    setNext("");
    setOpen(false);
  }

  return (
    <div className="mt-6 pt-5 border-t border-line">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full flex items-center justify-between text-[15px] font-medium">
        Password
        <span className="text-[13px] text-muted font-normal">{msg?.kind === "ok" && !open ? msg.text : open ? "Cancel" : "Change"}</span>
      </button>
      <div className={`expand ${open ? "open" : ""}`} inert={!open}>
        <div className="min-h-0 overflow-hidden">
          <form onSubmit={save} className="pt-4 flex flex-col gap-2">
            <label className="field block">
              <div className="field-label">Current password</div>
              <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className="w-full bg-transparent outline-none text-[15px]" />
            </label>
            <label className="field block">
              <div className="field-label">New password</div>
              <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className="w-full bg-transparent outline-none text-[15px]" />
              <div className="field-foot">At least 8 characters.</div>
            </label>
            {msg?.kind === "err" && <p className="fade-in px-1 text-[13px] text-[#d14343]">{msg.text}</p>}
            <button type="submit" disabled={busy || !current || next.length < 8} className="btn h-11 rounded-full text-[14px] disabled:bg-soft disabled:text-muted">
              {busy ? "Changing…" : "Change password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
