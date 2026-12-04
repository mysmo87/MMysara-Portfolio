import { kbConfigProblems } from "../config";
import { KbNotConfiguredError } from "../db";
import { can, type Permission } from "./rbac";
import { currentAdmin, type AdminContext } from "./session";

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

/** Mutating requests must come from this origin and carry the portal header. */
export function sameOriginMutation(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  if (request.headers.get("x-kb-admin") !== "1") return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Authorises an administration API request. Returns the admin context, or a
 * Response to send back (401, 403 or 503). Never exposes configuration
 * details to unauthenticated callers.
 */
export async function requireAdmin(request: Request, permission: Permission): Promise<AdminContext | Response> {
  if (kbConfigProblems().length) return json(503, { error: "The knowledge base is not configured." });
  if (!sameOriginMutation(request)) return json(403, { error: "Request rejected." });
  let ctx: AdminContext | null;
  try {
    ctx = await currentAdmin(request);
  } catch (err) {
    if (err instanceof KbNotConfiguredError) return json(503, { error: "The knowledge base is not configured." });
    throw err;
  }
  if (!ctx) return json(401, { error: "Authentication required." });
  if (!can(ctx.user.role, permission)) return json(403, { error: "You do not have permission for this action." });
  return ctx;
}

export const adminJson = json;

/** In-memory login throttle per client and email. */
const g = globalThis as typeof globalThis & { __kbLoginAttempts?: Map<string, number[]> };
const attempts: Map<string, number[]> = (g.__kbLoginAttempts ??= new Map<string, number[]>());

export function loginAllowed(key: string, now = Date.now()): boolean {
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < 15 * 60_000);
  attempts.set(key, recent);
  return recent.length < 5;
}

export function recordLoginFailure(key: string, now = Date.now()) {
  attempts.set(key, [...(attempts.get(key) ?? []), now]);
}

export function clearLoginFailures(key: string) {
  attempts.delete(key);
}
