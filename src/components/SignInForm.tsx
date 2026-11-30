"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    </form>
  );
}
