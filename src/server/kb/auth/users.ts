import { newId } from "../crypto";
import { privateDb } from "../db";
import { hashPassword, verifyPassword } from "./password";
import type { Role } from "./rbac";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

const MAX_FAILED = 8;
const LOCK_MINUTES = 15;

export async function createUser(input: { email: string; name: string; role: Role; password: string }): Promise<AdminUser> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error("A valid email is required.");
  const db = await privateDb();
  const user: AdminUser = { id: newId(), email, name: input.name.trim() || email, role: input.role };
  await db.query(
    "INSERT INTO admin_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,$5)",
    [user.id, user.email, user.name, user.role, await hashPassword(input.password)],
  );
  return user;
}

export async function countUsers(): Promise<number> {
  const rows = await (await privateDb()).query<{ n: number }>("SELECT count(*)::int AS n FROM admin_users");
  return rows[0]?.n ?? 0;
}

type Row = AdminUser & { password_hash: string; active: boolean; failed_attempts: number; locked_until: Date | null };

/** Verifies credentials with account lockout after repeated failures. */
export async function authenticate(emailInput: string, password: string): Promise<AdminUser | null> {
  const db = await privateDb();
  const email = emailInput.trim().toLowerCase();
  const [row] = await db.query<Row>(
    "SELECT id, email, name, role, password_hash, active, failed_attempts, locked_until FROM admin_users WHERE email = $1",
    [email],
  );
  if (!row) {
    // Spend comparable time so response timing does not reveal valid emails.
    await verifyPassword(password, "scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
    return null;
  }
  if (!row.active) return null;
  if (row.locked_until && new Date(row.locked_until).getTime() > Date.now()) return null;

  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) {
    await recordFailedAttempt(row.id);
    return null;
  }
  // The failure counter is cleared only when sign-in completes
  // (recordLoginSuccess), so a known password cannot be used to reset the
  // lockout between guesses at the second step.
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

/** Counts a failed password or code; locks the account after MAX_FAILED in a row. */
export async function recordFailedAttempt(userId: string) {
  const db = await privateDb();
  const [row] = await db.query<{ failed_attempts: number }>(
    "UPDATE admin_users SET failed_attempts = failed_attempts + 1 WHERE id = $1 RETURNING failed_attempts",
    [userId],
  );
  if (row && row.failed_attempts >= MAX_FAILED) {
    await db.query("UPDATE admin_users SET failed_attempts = 0, locked_until = $2 WHERE id = $1", [
      userId,
      new Date(Date.now() + LOCK_MINUTES * 60_000),
    ]);
  }
}

export async function recordLoginSuccess(userId: string) {
  await (await privateDb()).query(
    "UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, last_login_at = now() WHERE id = $1",
    [userId],
  );
}

/** True when the account is active and not temporarily locked. */
export async function userCanSignIn(userId: string): Promise<boolean> {
  const [row] = await (await privateDb()).query<{ active: boolean; locked_until: Date | null }>(
    "SELECT active, locked_until FROM admin_users WHERE id = $1",
    [userId],
  );
  return Boolean(row?.active) && !(row?.locked_until && new Date(row.locked_until).getTime() > Date.now());
}

export async function findUser(userId: string): Promise<AdminUser | null> {
  const [row] = await (await privateDb()).query<AdminUser>("SELECT id, email, name, role FROM admin_users WHERE id = $1", [userId]);
  return row ?? null;
}
