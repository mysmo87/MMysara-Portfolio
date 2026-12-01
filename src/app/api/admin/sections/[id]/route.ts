import { updateSection, type SectionPatch } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/sections/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "documents:review", async ({ user }) => {
    const patch = await readJson<SectionPatch>(request);
    await updateSection(id, patch, { id: user.id, email: user.email, role: user.role });
    return { ok: true };
  });
}
