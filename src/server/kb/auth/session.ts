import { clientAddress as visitorAddress } from "@/server/client-ip";
import { kbConfig } from "../config";
import { hashClient, newId } from "../crypto";
import { privateDb } from "../db";
import { mfaRequired } from "./mfa";
import { can, type Permission } from "./rbac";
import { createToken, SESSION_COOKIE, verifyToken } from "./token";
import type { AdminUser } from "./users";

export interface AdminContext {
  user: AdminUser;
  sessionId: string;
  clientHash: string;
}

/** The visitor's address, from headers the hosting edge controls (see client-ip.ts). */
export function clientAddress(request: Request): string {
  return visitorAddress(request.headers);
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

const secureCookies = () => process.env.NODE_ENV === "production" && process.env.ADMIN_COOKIE_INSECURE !== "true";

/** Creates a session. `mfa` records that the second sign-in step was completed. */
export async function createSession(user: AdminUser, request: Request, opts: { mfa: boolean }): Promise<string> {
  const db = await privateDb();
  const id = newId();
  const expiresAt = new Date(Date.now() + kbConfig().sessionHours * 3_600_000);
  await db.query("INSERT INTO admin_sessions (id, user_id, expires_at, client_hash, mfa) VALUES ($1,$2,$3,$4,$5)", [
    id,
    user.id,
    expiresAt,
    hashClient(clientAddress(request)),
    opts.mfa,
  ]);
  const token = createToken(id, expiresAt);
  return [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Expires=${expiresAt.toUTCString()}`,
    secureCookies() ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureCookies() ? "; Secure" : ""}`;
}

export async function revokeSession(sessionId: string) {
  await (await privateDb()).query("UPDATE admin_sessions SET revoked_at = now() WHERE id = $1", [sessionId]);
}

/** Resolves the signed-in administrator from the session cookie. */
export async function currentAdmin(request: Request): Promise<AdminContext | null> {
  const verified = verifyToken(readCookie(request, SESSION_COOKIE));
  if (!verified) return null;
  const db = await privateDb();
  const [row] = await db.query<AdminUser & { active: boolean; revoked_at: Date | null; expires_at: Date; mfa: boolean }>(
    `SELECT u.id, u.email, u.name, u.role, u.active, s.revoked_at, s.expires_at, s.mfa
       FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.id = $1`,
    [verified.sessionId],
  );
  if (!row || !row.active || row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) return null;
  // Sessions created without the second step (for example, before it was
  // required) are not accepted while two-step sign-in is required.
  if (mfaRequired() && !row.mfa) return null;
  return {
    user: { id: row.id, email: row.email, name: row.name, role: row.role },
    sessionId: verified.sessionId,
    clientHash: hashClient(clientAddress(request)),
  };
}

export { can, type Permission };
