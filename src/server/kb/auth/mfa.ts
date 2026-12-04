import QRCode from "qrcode";
import { decryptText, encryptText, newId, secretHash } from "../crypto";
import { privateDb } from "../db";
import { CHALLENGE_COOKIE, createChallengeToken } from "./token";
import {
  generateRecoveryCodes,
  generateTotpSecret,
  normalizeRecoveryCode,
  otpauthUri,
  verifyTotp,
} from "./totp";
import { findUser, recordFailedAttempt, userCanSignIn, type AdminUser } from "./users";

/**
 * Two-step sign-in for the administration portal. After a correct password,
 * the user proves possession of an authenticator app (or uses a single-use
 * recovery code). Users without an authenticator enroll one during sign-in;
 * no session exists until the second step succeeds.
 *
 * Protections: encrypted secrets, codes refused once used (replay), at most
 * MAX_CHALLENGE_ATTEMPTS guesses per challenge, failed codes counted toward
 * the account lockout, short challenge lifetimes and audit of every step.
 */

/** Required unless explicitly disabled (local development only). */
export const mfaRequired = (env: Record<string, string | undefined> = process.env) => env.ADMIN_MFA_REQUIRED !== "false";

const issuer = (env: Record<string, string | undefined> = process.env) => env.ADMIN_MFA_ISSUER?.trim().slice(0, 60) || "MM Knowledge Base";

const VERIFY_MINUTES = 5;
const ENROLL_MINUTES = 15;
export const MAX_CHALLENGE_ATTEMPTS = 5;

const secureCookies = () => process.env.NODE_ENV === "production" && process.env.ADMIN_COOKIE_INSECURE !== "true";

function challengeCookie(token: string, expiresAt: Date): string {
  return [
    `${CHALLENGE_COOKIE}=${token}`,
    "Path=/api/admin/auth",
    "HttpOnly",
    "SameSite=Strict",
    `Expires=${expiresAt.toUTCString()}`,
    secureCookies() ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export const clearChallengeCookie = () =>
  `${CHALLENGE_COOKIE}=; Path=/api/admin/auth; HttpOnly; SameSite=Strict; Max-Age=0${secureCookies() ? "; Secure" : ""}`;

export interface MfaState {
  enabled: boolean;
  enabledAt: string | null;
  recoveryCodesRemaining: number;
}

export async function mfaState(userId: string): Promise<MfaState> {
  const db = await privateDb();
  const [row] = await db.query<{ totp_enabled_at: Date | null }>("SELECT totp_enabled_at FROM admin_users WHERE id = $1", [userId]);
  const [codes] = await db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM admin_recovery_codes WHERE user_id = $1 AND used_at IS NULL",
    [userId],
  );
  return {
    enabled: Boolean(row?.totp_enabled_at),
    enabledAt: row?.totp_enabled_at ? new Date(row.totp_enabled_at).toISOString() : null,
    recoveryCodesRemaining: codes?.n ?? 0,
  };
}

export interface Enrollment {
  /** Base32 secret for manual entry. */
  secret: string;
  uri: string;
  /** QR code of the otpauth URI, as an SVG data URL. */
  qr: string;
}

export type SecondStep = { step: "done" } | { step: "verify"; cookie: string } | { step: "enroll"; cookie: string; enrollment: Enrollment };

/** Called after a correct password. Decides whether, and how, the second step happens. */
export async function beginSecondStep(user: AdminUser, clientHash: string): Promise<SecondStep> {
  const state = await mfaState(user.id);
  if (!state.enabled && !mfaRequired()) return { step: "done" };
  const db = await privateDb();
  // One pending challenge per user; older ones stop working.
  await db.query("UPDATE admin_login_challenges SET consumed_at = now() WHERE user_id = $1 AND consumed_at IS NULL", [user.id]);
  await db.query("DELETE FROM admin_login_challenges WHERE expires_at < now() - interval '1 day'");

  const purpose = state.enabled ? "verify" : "enroll";
  const secret = purpose === "enroll" ? generateTotpSecret() : null;
  const id = newId();
  const expiresAt = new Date(Date.now() + (purpose === "enroll" ? ENROLL_MINUTES : VERIFY_MINUTES) * 60_000);
  await db.query(
    "INSERT INTO admin_login_challenges (id, user_id, purpose, secret, expires_at, client_hash) VALUES ($1,$2,$3,$4,$5,$6)",
    [id, user.id, purpose, secret ? encryptText(secret) : null, expiresAt, clientHash],
  );
  const cookie = challengeCookie(createChallengeToken(id, expiresAt), expiresAt);
  if (purpose === "verify") return { step: "verify", cookie };

  const uri = otpauthUri(secret!, user.email, issuer());
  const svg = await QRCode.toString(uri, { type: "svg", errorCorrectionLevel: "M", margin: 2, color: { dark: "#0a1020", light: "#ffffff" } });
  return { step: "enroll", cookie, enrollment: { secret: secret!, uri, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` } };
}

export type SecondStepResult =
  | { ok: true; user: AdminUser; method: "authenticator" | "recovery_code" | "enrollment"; recoveryCodes?: string[]; recoveryCodesRemaining?: number }
  | { ok: false; reason: "expired" | "invalid" | "locked"; userId?: string };

async function consume(challengeId: string): Promise<boolean> {
  const rows = await (await privateDb()).query(
    "UPDATE admin_login_challenges SET consumed_at = now() WHERE id = $1 AND consumed_at IS NULL RETURNING id",
    [challengeId],
  );
  return rows.length > 0;
}

/** Atomically records a used authenticator step; false if that step (or a later one) was already used. */
async function claimStep(userId: string, step: number): Promise<boolean> {
  const rows = await (await privateDb()).query(
    "UPDATE admin_users SET totp_last_step = $2 WHERE id = $1 AND (totp_last_step IS NULL OR totp_last_step < $2) RETURNING id",
    [userId, step],
  );
  return rows.length > 0;
}

async function replaceRecoveryCodes(userId: string): Promise<string[]> {
  const db = await privateDb();
  const codes = generateRecoveryCodes();
  await db.query("DELETE FROM admin_recovery_codes WHERE user_id = $1", [userId]);
  for (const code of codes) {
    await db.query("INSERT INTO admin_recovery_codes (id, user_id, code_hash) VALUES ($1,$2,$3)", [newId(), userId, secretHash("recovery", code)]);
  }
  return codes;
}

async function userSecret(userId: string): Promise<{ secret: string; lastStep: number | null } | null> {
  const [row] = await (await privateDb()).query<{ totp_secret: string | null; totp_last_step: string | number | null }>(
    "SELECT totp_secret, totp_last_step FROM admin_users WHERE id = $1",
    [userId],
  );
  if (!row?.totp_secret) return null;
  return { secret: decryptText(row.totp_secret), lastStep: row.totp_last_step == null ? null : Number(row.totp_last_step) };
}

/** Verifies the code for a pending challenge. A session may be created only when this returns ok. */
export async function completeSecondStep(challengeId: string, rawCode: string, now = Date.now()): Promise<SecondStepResult> {
  const db = await privateDb();
  const code = String(rawCode ?? "").slice(0, 40);
  // Count the attempt before checking it, atomically, so parallel guesses cannot exceed the limit.
  const [ch] = await db.query<{ user_id: string; purpose: "verify" | "enroll"; secret: string | null; attempts: number }>(
    `UPDATE admin_login_challenges SET attempts = attempts + 1
      WHERE id = $1 AND consumed_at IS NULL AND expires_at > $3 AND attempts < $2
      RETURNING user_id, purpose, secret, attempts`,
    // Expiry is written and checked with the application clock, never mixed with the database clock.
    [challengeId, MAX_CHALLENGE_ATTEMPTS, new Date(now)],
  );
  if (!ch) return { ok: false, reason: "expired" };
  if (!(await userCanSignIn(ch.user_id))) {
    await consume(challengeId);
    return { ok: false, reason: "locked", userId: ch.user_id };
  }
  const user = await findUser(ch.user_id);
  if (!user) return { ok: false, reason: "expired" };

  if (ch.purpose === "enroll" && ch.secret) {
    const step = verifyTotp(decryptText(ch.secret), code, { now });
    if (step !== null) {
      if (!(await consume(challengeId))) return { ok: false, reason: "expired" };
      await db.query("UPDATE admin_users SET totp_secret = $2, totp_enabled_at = now(), totp_last_step = $3 WHERE id = $1", [
        user.id,
        ch.secret,
        step,
      ]);
      return { ok: true, user, method: "enrollment", recoveryCodes: await replaceRecoveryCodes(user.id) };
    }
  } else if (ch.purpose === "verify") {
    const stored = await userSecret(user.id);
    if (!stored) {
      await consume(challengeId);
      return { ok: false, reason: "expired" };
    }
    const recovery = normalizeRecoveryCode(code);
    if (recovery) {
      const used = await db.query(
        "UPDATE admin_recovery_codes SET used_at = now() WHERE user_id = $1 AND code_hash = $2 AND used_at IS NULL RETURNING id",
        [user.id, secretHash("recovery", recovery)],
      );
      if (used.length > 0 && (await consume(challengeId))) {
        return { ok: true, user, method: "recovery_code", recoveryCodesRemaining: (await mfaState(user.id)).recoveryCodesRemaining };
      }
    } else {
      const step = verifyTotp(stored.secret, code, { now, lastUsedStep: stored.lastStep });
      if (step !== null && (await claimStep(user.id, step)) && (await consume(challengeId))) {
        return { ok: true, user, method: "authenticator" };
      }
    }
  }

  await recordFailedAttempt(user.id);
  if (ch.attempts >= MAX_CHALLENGE_ATTEMPTS) {
    await consume(challengeId);
    return { ok: false, reason: "expired", userId: user.id };
  }
  return { ok: false, reason: "invalid", userId: user.id };
}

/** Issues a fresh set of recovery codes after checking a current authenticator code. */
export async function regenerateRecoveryCodes(userId: string, code: string, now = Date.now()): Promise<string[] | null> {
  const stored = await userSecret(userId);
  if (!stored) return null;
  const step = verifyTotp(stored.secret, code, { now, lastUsedStep: stored.lastStep });
  if (step === null || !(await claimStep(userId, step))) {
    await recordFailedAttempt(userId);
    return null;
  }
  return replaceRecoveryCodes(userId);
}

/**
 * Removes a user's authenticator and recovery codes and signs them out
 * everywhere, so they enroll again at their next sign-in. For a lost device;
 * run from the server shell (scripts/kb-reset-mfa.mts).
 */
export async function resetMfa(email: string): Promise<AdminUser | null> {
  const db = await privateDb();
  const [user] = await db.query<AdminUser>("SELECT id, email, name, role FROM admin_users WHERE email = $1", [email.trim().toLowerCase()]);
  if (!user) return null;
  await db.query("UPDATE admin_users SET totp_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE id = $1", [user.id]);
  await db.query("DELETE FROM admin_recovery_codes WHERE user_id = $1", [user.id]);
  await db.query("UPDATE admin_login_challenges SET consumed_at = now() WHERE user_id = $1 AND consumed_at IS NULL", [user.id]);
  await db.query("UPDATE admin_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [user.id]);
  return user;
}
