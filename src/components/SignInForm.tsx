"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [demoBusy, setDemoBusy] = useState(false);

  async function tryDemo() {
    setDemoBusy(true);
    setError("");
    const res = await fetch("/api/auth/demo", { method: "POST" }).catch(() => null);
    if (res?.ok) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    setError("The demo isn't available right now.");
    setDemoBusy(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/signin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    if (res?.ok) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setError(data?.error ?? "Couldn't reach Puffin. Try again.");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="sq card-shadow bg-white p-2.5 w-full max-w-[400px]" style={{ ["--r" as string]: "32px" }}>
      <label className="field block">
        <div className="field-label">Email</div>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full bg-transparent outline-none text-[16px] placeholder:text-faint"
        />
      </label>
      <label className="field block mt-2">
        <div className="field-label">Password</div>
        <input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-transparent outline-none text-[16px]"
        />
      </label>
      {error && <p className="fade-in px-3 pt-3 text-[14px] text-[#d14343]">{error}</p>}
      <button type="submit" className="btn btn-primary mt-3" disabled={busy}>
        {busy && <span className="spinner" />}
        <span key={String(busy)} className="fade-in">{busy ? "Signing in…" : "Sign in"}</span>
      </button>
      <div className="flex items-center gap-3 px-3 my-3 text-[12px] text-faint">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <button type="button" onClick={tryDemo} disabled={demoBusy} className="btn-secondary flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-[#ececee]">
        {demoBusy && <span className="spinner" />}
        <span key={String(demoBusy)} className="fade-in">{demoBusy ? "Opening the demo…" : "Try the demo"}</span>
      </button>
      <p className="px-3 pt-2.5 pb-1 text-center text-[12px] text-muted">Sample data, no real money. No sign-up needed.</p>
    </form>
  );
}
