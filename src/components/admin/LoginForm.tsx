"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetch, ApiError } from "./api";
import { Button, Field, inputClass, Notice } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminFetch("/api/admin/auth/login", { method: "POST", json: { email, password } });
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 503 ? "The knowledge base is not configured on this server." : (err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-navy/50 p-7">
        <span className="text-gold-gradient text-3xl font-bold tracking-[-0.06em]">MM.</span>
        <h1 className="mt-4 text-xl font-medium">Knowledge Base Administration</h1>
        <p className="mt-1 text-sm text-silver">Authorized administrators only.</p>
        <div className="mt-6 space-y-4">
          <Field label="Email">
            <input className={inputClass} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button variant="primary" type="submit" busy={busy} className="w-full">
            Sign in
          </Button>
        </div>
      </form>
    </div>
  );
}
