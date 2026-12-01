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

const mac = (key: Buffer, value: string) => createHmac("sha256", key).update(`session:${value}`).digest("base64url");

export function createToken(sessionId: string, expiresAt: Date): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const body = `${sessionId}.${Math.floor(expiresAt.getTime() / 1000)}`;
  return `${body}.${mac(key, body)}`;
}

export function verifyToken(token: string | undefined | null): { sessionId: string; expiresAt: Date } | null {
  const key = secret();
  if (!key || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, exp, sig] = parts;
  const expected = Buffer.from(mac(key, `${sessionId}.${exp}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const expiresAt = new Date(Number(exp) * 1000);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) return null;
  if (!/^[a-f0-9-]{36}$/.test(sessionId)) return null;
  return { sessionId, expiresAt };
}
