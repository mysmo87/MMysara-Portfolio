import { adminJson, requireAdmin } from "./auth/guard";
import type { Permission } from "./auth/rbac";
import type { AdminContext } from "./auth/session";
import { KbNotConfiguredError } from "./db";
import { KbError } from "./documents";
import { ensureWorker } from "./jobs";

/**
 * Wraps an administration API handler: authentication, permission check,
 * background worker start-up and safe error responses.
 */
export async function withAdmin(
  request: Request,
  permission: Permission,
  handler: (ctx: AdminContext) => Promise<Response | Record<string, unknown>>,
): Promise<Response> {
  const ctx = await requireAdmin(request, permission);
  if (ctx instanceof Response) return ctx;
  ensureWorker();
  try {
    const result = await handler(ctx);
    return result instanceof Response ? result : adminJson(200, result);
  } catch (err) {
    if (err instanceof KbError) return adminJson(err.status, { error: err.message });
    if (err instanceof KbNotConfiguredError) return adminJson(503, { error: "The knowledge base is not configured." });
    console.error("[kb-admin]", err);
    return adminJson(500, { error: "The request could not be completed." });
  }
}

/**
 * Reads a request body up to `maxBytes`, stopping as soon as the limit is
 * passed so an oversized upload is never held in memory in full.
 */
export async function readLimitedBody(request: Request, maxBytes: number): Promise<Buffer> {
  const declared = Number(request.headers.get("content-length") ?? "");
  if (Number.isFinite(declared) && declared > maxBytes) throw new KbError("The upload is too large.", 413);
  if (!request.body) return Buffer.alloc(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new KbError("The upload is too large.", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, total);
}

export async function readJson<T>(request: Request, maxBytes = 200_000): Promise<T> {
  const raw = await request.text();
  if (raw.length > maxBytes) throw new KbError("The request is too large.", 413);
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new KbError("The request could not be read.");
  }
}
