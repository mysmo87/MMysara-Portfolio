import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Session token: "<sessionId>.<expiresEpochSeconds>.<hmac>". The signature
 * lets the proxy reject forged cookies without a database lookup; route
 * handlers additionally check the session row (revocation, user status).
 * Kept free of database imports so the proxy can use it.
 */
export const SESSION_COOKIE = "kb_session";

function secret(): Buffer | null {
  const raw = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

/** Short-lived cookie that carries a pending two-step sign-in challenge. */
export const CHALLENGE_COOKIE = "kb_signin";

type Scope = "session" | "challenge";

const mac = (key: Buffer, scope: Scope, value: string) => createHmac("sha256", key).update(`${scope}:${value}`).digest("base64url");

function create(scope: Scope, id: string, expiresAt: Date): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const body = `${id}.${Math.floor(expiresAt.getTime() / 1000)}`;
  return `${body}.${mac(key, scope, body)}`;
}

export const createToken = (sessionId: string, expiresAt: Date) => create("session", sessionId, expiresAt);
export const createChallengeToken = (challengeId: string, expiresAt: Date) => create("challenge", challengeId, expiresAt);

export function verifyToken(token: string | undefined | null): { sessionId: string; expiresAt: Date } | null {
  return verify("session", token);
}

export function verifyChallengeToken(token: string | undefined | null): { challengeId: string; expiresAt: Date } | null {
  const v = verify("challenge", token);
  return v ? { challengeId: v.sessionId, expiresAt: v.expiresAt } : null;
}

function verify(scope: Scope, token: string | undefined | null): { sessionId: string; expiresAt: Date } | null {
  const key = secret();
  if (!key || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, exp, sig] = parts;
  const expected = Buffer.from(mac(key, scope, `${sessionId}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const expiresAt = new Date(Number(exp) * 1000);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return null;
  if (!/^[a-f0-9-]{36}$/.test(sessionId)) return null;
  return { sessionId, expiresAt };
}
