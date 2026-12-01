import { newId } from "./crypto";
import { privateDb } from "./db";

export interface Actor {
  id: string;
  email: string;
  role: string;
}

/** Append-only audit trail of administrative actions (stored in the private database). */
export async function audit(
  actor: Actor | null,
  action: string,
  target?: { type: string; id?: string | null },
  details: Record<string, unknown> = {},
  clientHash?: string,
) {
  const db = await privateDb();
  await db.query(
    "INSERT INTO audit_log (id, actor_id, actor_email, role, action, target_type, target_id, details, client_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [newId(), actor?.id ?? null, actor?.email ?? null, actor?.role ?? null, action, target?.type ?? null, target?.id ?? null, JSON.stringify(details), clientHash ?? null],
  );
}
