import { decideDetection, KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/detections/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:review", async ({ user }) => {
    const body = await readJson<{ decision: "accepted" | "rejected"; replacement?: string }>(request);
    if (body.decision !== "accepted" && body.decision !== "rejected") throw new KbError("Unknown decision.");
    await decideDetection(id, body.decision, body.replacement, { id: user.id, email: user.email, role: user.role });
    return { ok: true };
  });
}
