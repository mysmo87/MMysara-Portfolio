import { decryptText } from "../crypto";
import { indexDb, privateDb } from "../db";
import { answerQuestion, type ChatTurn } from "./answer";

/**
 * Private testing playground: retrieval with scores, the generated answer,
 * the output-protection report, and (for permitted roles) the original text
 * behind each sanitized chunk for side-by-side comparison.
 */
export async function runPlayground(
  input: { question: string; history: ChatTurn[]; solution?: { slug: string; name: string }; scope: "published" | "all"; generate: boolean; filters?: { solutions?: string[]; domains?: string[]; classification?: string[] } },
  ctx: { canSeeOriginal: boolean; clientHash: string },
) {
  const out = await answerQuestion({
    messages: [...input.history, { role: "user", content: input.question }],
    solution: input.solution,
    scope: input.scope,
    filters: input.filters,
    channel: "playground",
    clientHash: `playground:${ctx.clientHash}`,
    generate: input.generate,
  });

  const db = await privateDb();
  const chunkIds = out.retrieval.chunks.map((c) => c.id);
  const sources: Record<string, { document: string; sections: { sanitized: string; original: string | null }[] }> = {};
  if (chunkIds.length) {
    const rows = await db.query<{ chunk_id: string; public_label: string; original_name_enc: string; sanitized_text: string; original_enc: string | null; ordinal: number }>(
      `SELECT cs.chunk_id, d.public_label, d.original_name_enc, s.sanitized_text, s.original_enc, s.ordinal
         FROM chunk_sources cs JOIN sections s ON s.id = cs.section_id JOIN documents d ON d.id = cs.document_id
        WHERE cs.chunk_id = ANY($1) ORDER BY s.ordinal`,
      [chunkIds],
    );
    for (const r of rows) {
      const entry = (sources[r.chunk_id] ??= {
        document: ctx.canSeeOriginal ? `${decryptText(r.original_name_enc)} (${r.public_label})` : r.public_label,
        sections: [],
      });
      entry.sections.push({ sanitized: r.sanitized_text, original: ctx.canSeeOriginal && r.original_enc ? decryptText(r.original_enc) : null });
    }
  }
  return { ...out, sources };
}

export async function rateAnswer(traceId: string, rating: "approved" | "rejected", email: string) {
  await (await indexDb()).query("UPDATE answer_traces SET rating = $2, rated_by = $3 WHERE id = $1 AND channel = 'playground'", [traceId, rating, email]);
}
