import { can, type Permission } from "@/server/kb/auth/rbac";
import { documentAction, KbError, type DocumentAction } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

const PERMISSION: Record<DocumentAction, Permission> = {
  approve: "documents:approve",
  reject: "documents:approve",
  index: "documents:approve",
  reopen: "documents:review",
  reprocess: "documents:review",
  publish: "documents:publish",
  archive: "documents:publish",
};

export async function POST(request: Request, ctx: RouteContext<"/api/admin/documents/[id]/action">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:review", async ({ user }) => {
    const body = await readJson<{ action: DocumentAction; approveRemaining?: boolean }>(request);
    if (!(body.action in PERMISSION)) throw new KbError("Unknown action.");
    if (!can(user.role, PERMISSION[body.action])) throw new KbError("You do not have permission for this action.", 403);
    await documentAction(id, body.action, { id: user.id, email: user.email, role: user.role }, { approveRemaining: Boolean(body.approveRemaining) });
    return { ok: true };
  });
}
