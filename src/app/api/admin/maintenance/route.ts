import { audit } from "@/server/kb/audit";
import { kbConfig } from "@/server/kb/config";
import { privateDb } from "@/server/kb/db";
import { applyRetention, KbError, rebuildAllFingerprints } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";
import { enqueue } from "@/server/kb/jobs";
import { rebuildIndexTable } from "@/server/kb/rag/index-store";

export async function POST(request: Request) {
  return withAdmin(request, "maintenance:run", async ({ user }) => {
    const actor = { id: user.id, email: user.email, role: user.role };
    const { action } = await readJson<{ action?: string }>(request);
    if (action === "retention") return applyRetention(actor);
    if (action === "rebuild-fingerprints") {
      const documents = await rebuildAllFingerprints();
      await audit(actor, "maintenance.rebuild-fingerprints", { type: "system" }, { documents });
      return { documents };
    }
    if (action === "reindex" || action === "rebuild-index") {
      if (action === "rebuild-index") {
        const { embedding } = kbConfig();
        await rebuildIndexTable(embedding.provider, embedding.model, embedding.dimensions);
      }
      const docs = await (await privateDb()).query<{ id: string }>("SELECT id FROM documents WHERE status IN ('indexed', 'published')");
      for (const d of docs) await enqueue("index", d.id);
      await audit(actor, `maintenance.${action}`, { type: "system" }, { documents: docs.length });
      return { queued: docs.length };
    }
    throw new KbError("Unknown maintenance action.");
  });
}
