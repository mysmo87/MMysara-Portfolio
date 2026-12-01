import { KbError, redactRemaining } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

/** Bulk decision: accept every suggested redaction still awaiting a decision. */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/documents/[id]/detections">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:review", async ({ user }) => {
    const body = await readJson<{ action?: string }>(request);
    if (body.action !== "redact_remaining") throw new KbError("Unknown action.");
    return { ok: true, ...(await redactRemaining(id, { id: user.id, email: user.email, role: user.role })) };
  });
}
