import { KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";
import { rateAnswer } from "@/server/kb/rag/playground";

export async function POST(request: Request) {
  return withAdmin(request, "playground:rate", async ({ user }) => {
    const body = await readJson<{ traceId?: string; rating?: string }>(request);
    if (!body.traceId || (body.rating !== "approved" && body.rating !== "rejected")) throw new KbError("Invalid rating.");
    await rateAnswer(body.traceId, body.rating, user.email);
    return { ok: true };
  });
}
