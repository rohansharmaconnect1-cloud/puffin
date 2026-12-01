"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

// One form for both signing in and creating an account.
export function SignInForm({ mode = "signin" }: { mode?: "signin" | "signup" }) {
  const router = useRouter();
  const signup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (signup && password.length < 8) return setError("Use at least 8 characters for your password.");
    setBusy(true);
    setError("");
    const res = await fetch(signup ? "/api/auth/signup" : "/api/auth/signin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(signup ? { name, email, password } : { email, password }),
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

  const label = signup ? (busy ? "Creating your account…" : "Create account") : busy ? "Signing in…" : "Sign in";

  return (
    <form onSubmit={submit} className="sq card-shadow bg-white p-2.5 w-full max-w-[400px]" style={{ ["--r" as string]: "32px" }}>
      {signup && (
        <label className="field block mb-2">
          <div className="field-label">Your name</div>
          <input
            autoComplete="name"
            required
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Maria"
            className="w-full bg-transparent outline-none text-[16px] placeholder:text-faint"
          />
        </label>
      )}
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
          autoComplete={signup ? "new-password" : "current-password"}
          required
          minLength={signup ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-transparent outline-none text-[16px]"
        />
        {signup && <div className="field-foot">At least 8 characters.</div>}
      </label>
      {error && <p className="fade-in px-3 pt-3 text-[14px] text-[#d14343]">{error}</p>}
      <button type="submit" className="btn btn-primary mt-3" disabled={busy}>
        {busy && <span className="spinner" />}
        <span key={label} className="fade-in">{label}</span>
      </button>
    </form>
  );
}
