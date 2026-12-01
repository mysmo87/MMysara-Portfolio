import { deleteDictionaryEntry, updateDictionaryEntry, type DictionaryInput } from "@/server/kb/dictionary-store";
import { KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/dictionary/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "dictionary:write", async ({ user }) => {
    try {
      await updateDictionaryEntry(id, await readJson<DictionaryInput>(request), { id: user.id, email: user.email, role: user.role });
    } catch (err) {
      throw new KbError((err as Error).message);
    }
    return { ok: true };
  });
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/dictionary/[id]">) {
  const { id } = await ctx.params;
  return withAdmin(request, "dictionary:write", async ({ user }) => {
    await deleteDictionaryEntry(id, { id: user.id, email: user.email, role: user.role });
    return { ok: true };
  });
}
