import { can } from "@/server/kb/auth/rbac";
import { decideDetection, KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/detections/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:review", async ({ user }) => {
    const body = await readJson<{ decision: "accepted" | "rejected"; replacement?: string; applyToAll?: boolean; alwaysAllow?: boolean }>(request);
    if (body.decision !== "accepted" && body.decision !== "rejected") throw new KbError("Unknown decision.");
    if (body.alwaysAllow && !can(user.role, "dictionary:write")) throw new KbError("Only administrators can change the allow-list.", 403);
    const result = await decideDetection(id, body.decision, body.replacement, { id: user.id, email: user.email, role: user.role }, {
      applyToAll: Boolean(body.applyToAll),
      alwaysAllow: Boolean(body.alwaysAllow),
    });
    return { ok: true, ...result };
  });
}
