"use client";

import { useEffect, useState } from "react";
import { adminFetch, formatDate } from "./api";
import { RecoveryCodes } from "./RecoveryCodes";
import { Badge, Button, Field, inputClass, Notice, PageTitle, Panel } from "./ui";

interface MfaStatus {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
  required: boolean;
}

/** The signed-in user's own sign-in security: two-step status and recovery codes. */
export function SecurityPage() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    adminFetch<MfaStatus>("/api/admin/account/mfa")
      .then(setStatus)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const regenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await adminFetch<{ recoveryCodes: string[] }>("/api/admin/account/mfa", {
        method: "POST",
        json: { action: "regenerate-recovery-codes", code },
      });
      setCodes(res.recoveryCodes);
      setCode("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Account security" subtitle="Two-step sign-in protects this portal even if a password is exposed." />
      {error && <Notice tone="error">{error}</Notice>}
      <Panel title="Two-step sign-in">
        {!status ? (
          <p className="text-sm text-muted">Loading</p>
        ) : (
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="meta">Status</dt>
              <dd className="mt-1">{status.enabled ? <Badge tone="green">On</Badge> : <Badge tone="red">Not set up</Badge>}</dd>
            </div>
            <div>
              <dt className="meta">Set up</dt>
              <dd className="mt-1 text-silver">{status.enabledAt ? formatDate(status.enabledAt) : "Not yet"}</dd>
            </div>
            <div>
              <dt className="meta">Recovery codes left</dt>
              <dd className={`mt-1 ${status.recoveryCodesRemaining <= 3 ? "text-[#ff9a9d]" : "text-silver"}`}>{status.recoveryCodesRemaining} of 10</dd>
            </div>
          </dl>
        )}
        {status && !status.required && (
          <p className="mt-4 text-xs text-muted">Two-step sign-in is optional on this server (ADMIN_MFA_REQUIRED=false). Keep it required in production.</p>
        )}
      </Panel>

      {status?.enabled && (
        <Panel title="Create new recovery codes">
          {codes ? (
            <div className="space-y-3">
              <Notice tone="success">New codes created. Your previous recovery codes no longer work.</Notice>
              <RecoveryCodes codes={codes} />
            </div>
          ) : (
            <form onSubmit={regenerate} className="max-w-sm space-y-3">
              <p className="text-sm text-silver">Replaces all of your recovery codes. Confirm with the current code from your authenticator app.</p>
              <Field label="6-digit code">
                <input
                  className={`${inputClass} font-mono tracking-[0.3em]`}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  required
                />
              </Field>
              <Button variant="primary" type="submit" busy={busy}>
                Create new codes
              </Button>
            </form>
          )}
        </Panel>
      )}

      <Panel title="Lost or replaced phone">
        <p className="text-sm leading-relaxed text-silver">
          Sign in with a recovery code, then create new codes here. If no recovery codes are left, the server owner can reset two-step sign-in from
          the hosting shell with <code className="font-mono text-[12px] text-ivory">npm run kb:reset-mfa -- --email your@email</code>. You then set
          up a new authenticator at your next sign-in.
        </p>
      </Panel>
    </div>
  );
}
