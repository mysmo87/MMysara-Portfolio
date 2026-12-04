"use client";

import { useState, type ReactNode } from "react";
import { adminFetch, ApiError } from "./api";
import { RecoveryCodes } from "./RecoveryCodes";
import { Button, Field, inputClass, Notice } from "./ui";

interface Enrollment {
  secret: string;
  uri: string;
  qr: string;
}

type Stage =
  | { kind: "credentials" }
  | { kind: "verify"; recovery: boolean }
  | { kind: "enroll"; enrollment: Enrollment }
  | { kind: "codes"; codes: string[] };

interface LoginResponse {
  step: "done" | "verify" | "enroll";
  enrollment?: Enrollment;
}

interface VerifyResponse {
  step: "done";
  recoveryCodes?: string[];
  recoveryCodesRemaining?: number;
}

/**
 * Full page load into the portal, so the sign-in screen (and any secret,
 * QR code or recovery codes it held) does not stay alive in memory.
 */
const enterPortal = () => window.location.replace("/admin");

const groupSecret = (s: string) => s.match(/.{1,4}/g)?.join(" ") ?? s;

/**
 * Sign-in in two steps: password, then a code from an authenticator app.
 * First-time users set up their authenticator here and receive recovery codes.
 */
export function LoginForm() {
  const [stage, setStage] = useState<Stage>({ kind: "credentials" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fail = (err: unknown) => {
    if (err instanceof ApiError && err.data.restart) {
      setStage({ kind: "credentials" });
      setPassword("");
      setCode("");
    }
    setError(err instanceof ApiError && err.status === 503 ? "The knowledge base is not configured on this server." : (err as Error).message);
    setBusy(false);
  };

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await adminFetch<LoginResponse>("/api/admin/auth/login", { method: "POST", json: { email, password } });
      setPassword("");
      setCode("");
      if (res.step === "done") return enterPortal();
      setStage(res.step === "enroll" && res.enrollment ? { kind: "enroll", enrollment: res.enrollment } : { kind: "verify", recovery: false });
      setBusy(false);
    } catch (err) {
      fail(err);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await adminFetch<VerifyResponse>("/api/admin/auth/verify", { method: "POST", json: { code } });
      setCode("");
      if (res.recoveryCodes?.length) {
        setStage({ kind: "codes", codes: res.recoveryCodes });
        setBusy(false);
        return;
      }
      if (typeof res.recoveryCodesRemaining === "number") {
        sessionStorageSafe(`You used a recovery code. ${res.recoveryCodesRemaining} remain. Create new codes under Account security.`);
      }
      enterPortal();
    } catch (err) {
      fail(err);
    }
  };

  const codeInput = (recovery: boolean) => (
    <Field label={recovery ? "Recovery code" : "6-digit code"} hint={recovery ? "Each recovery code works once." : undefined}>
      <input
        className={`${inputClass} font-mono tracking-[0.3em]`}
        value={code}
        onChange={(e) => setCode(recovery ? e.target.value.slice(0, 20) : e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode={recovery ? "text" : "numeric"}
        autoComplete="one-time-code"
        autoCapitalize="off"
        spellCheck={false}
        placeholder={recovery ? "xxxxx-xxxxx" : "000000"}
        autoFocus
        required
      />
    </Field>
  );

  let content: ReactNode;
  if (stage.kind === "credentials") {
    content = (
      <form onSubmit={submitCredentials} className="mt-6 space-y-4">
        <Field label="Email">
          <input className={inputClass} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <Button variant="primary" type="submit" busy={busy} className="w-full">
          Continue
        </Button>
      </form>
    );
  } else if (stage.kind === "verify") {
    content = (
      <form onSubmit={submitCode} className="mt-6 space-y-4">
        <p className="text-sm text-silver">
          {stage.recovery
            ? "Enter one of the recovery codes you saved when you set up two-step sign-in."
            : "Open your authenticator app and enter the current code for this site."}
        </p>
        {codeInput(stage.recovery)}
        {error && <Notice tone="error">{error}</Notice>}
        <Button variant="primary" type="submit" busy={busy} className="w-full">
          Verify and sign in
        </Button>
        <button
          type="button"
          className="w-full text-center text-[12px] text-muted underline-offset-4 hover:text-silver hover:underline"
          onClick={() => {
            setStage({ kind: "verify", recovery: !stage.recovery });
            setCode("");
            setError(null);
          }}
        >
          {stage.recovery ? "Use the authenticator app instead" : "Lost your phone? Use a recovery code"}
        </button>
      </form>
    );
  } else if (stage.kind === "enroll") {
    content = (
      <form onSubmit={submitCode} className="mt-6 space-y-4">
        <Notice tone="info">Two-step sign-in is required for this portal. Set it up once; it takes about a minute.</Notice>
        <ol className="space-y-3 text-sm text-silver">
          <li>
            <span className="text-ivory">1.</span> Install an authenticator app on your phone, such as Microsoft Authenticator, Google Authenticator or
            1Password.
          </li>
          <li>
            <span className="text-ivory">2.</span> In the app, add an account and scan this code.
          </li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- server-generated QR code data URL */}
        <img src={stage.enrollment.qr} alt="QR code to add this portal to your authenticator app" className="mx-auto h-48 w-48 rounded-lg bg-white p-2" />
        <p className="text-center text-[12px] text-muted">
          Signing in on the same phone?{" "}
          <a href={stage.enrollment.uri} className="text-gold underline-offset-4 hover:underline">
            Add to authenticator app
          </a>
        </p>
        <details className="text-[12px] text-muted">
          <summary className="cursor-pointer hover:text-silver">Cannot scan? Enter this key manually</summary>
          <p className="mt-2 select-all break-all rounded-lg border border-line bg-abyss/60 p-3 font-mono text-[13px] tracking-wider text-ivory">
            {groupSecret(stage.enrollment.secret)}
          </p>
          <p className="mt-1">Time-based, 6 digits, every 30 seconds.</p>
        </details>
        <p className="text-sm text-silver">
          <span className="text-ivory">3.</span> Enter the 6-digit code the app shows.
        </p>
        {codeInput(false)}
        {error && <Notice tone="error">{error}</Notice>}
        <Button variant="primary" type="submit" busy={busy} className="w-full">
          Confirm and sign in
        </Button>
      </form>
    );
  } else {
    content = (
      <div className="mt-6 space-y-4">
        <Notice tone="success">Two-step sign-in is set up.</Notice>
        <p className="text-sm text-silver">
          Save these recovery codes somewhere safe and private, such as a password manager. If you lose your phone, each code lets you sign in
          once. They will not be shown again.
        </p>
        <RecoveryCodes codes={stage.codes} />
        <label className="flex items-start gap-2 text-sm text-silver">
          <input type="checkbox" className="mt-1" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
          I have saved these codes
        </label>
        <Button variant="primary" type="button" disabled={!saved} className="w-full" onClick={enterPortal}>
          Continue to the portal
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-navy/50 p-7">
        <span className="text-gold-gradient text-3xl font-bold tracking-[-0.06em]">MM.</span>
        <h1 className="mt-4 text-xl font-medium">
          {stage.kind === "credentials" ? "Knowledge Base Administration" : stage.kind === "codes" ? "Recovery codes" : "Two-step sign-in"}
        </h1>
        <p className="mt-1 text-sm text-silver">Authorized administrators only.</p>
        {content}
      </div>
    </div>
  );
}

/** Leaves a one-time message for the portal dashboard (ignored if storage is unavailable). */
function sessionStorageSafe(message: string) {
  try {
    sessionStorage.setItem("kb:notice", message);
  } catch {
    // Storage blocked: the dashboard simply shows no notice.
  }
}
