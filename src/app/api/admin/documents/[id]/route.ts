import { connection } from "next/server";
import { can } from "@/server/kb/auth/rbac";
import { deleteDocument, documentDetail } from "@/server/kb/documents";
import { withAdmin } from "@/server/kb/http";

export async function GET(request: Request, ctx: RouteContext<"/api/admin/documents/[id]">) {
  await connection();
  const { id } = await ctx.params;
  return withAdmin(request, "documents:read", async ({ user }) => documentDetail(id, can(user.role, "documents:original")));
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/documents/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:delete", async ({ user }) => {
    await deleteDocument(id, { id: user.id, email: user.email, role: user.role });
    return { ok: true };
  });
}
