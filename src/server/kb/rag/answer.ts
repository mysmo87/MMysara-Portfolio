import { advisorConfig, isConfigured } from "@/server/advisor/config";
import { knowledgeBase, renderKnowledge } from "@/server/advisor/knowledge";
import { contextInstructions } from "@/server/advisor/prompt";
import { askClaude } from "@/server/advisor/provider";
import { newId } from "../crypto";
import { indexDb } from "../db";
import { excludedDocuments, recordExposure } from "./exposure";
import { protect, type GuardResult } from "./guard";
import { chunkCounts, fingerprintSet } from "./index-store";
import { extractCitations, knowledgeTurn, ragSystemInstructions, REWRITE_NOTE } from "./prompt";
import { retrieve, type RetrievalResult } from "./retrieve";

/**
 * Retrieval-augmented answer pipeline used by the public AI Advisor and the
 * private playground. Reads only the public knowledge index.
 */

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AnswerInput {
  messages: ChatTurn[];
  solution?: { slug: string; name: string };
  /** Domain page the visitor is on, and its open tab. */
  page?: { domainId: string; domainName: string; tab?: string };
  scope: "published" | "all";
  channel: "public" | "playground";
  clientHash: string;
  filters?: { solutions?: string[]; domains?: string[]; classification?: string[] };
  generate?: boolean;
}

export interface AnswerOutput {
  reply: string | null;
  references: string[];
  retrieval: RetrievalResult;
  guard: GuardResult | null;
  llmConfigured: boolean;
  declined: boolean;
  error: boolean;
  traceId: string;
}

export async function answerQuestion(input: AnswerInput): Promise<AnswerOutput> {
  const question = input.messages[input.messages.length - 1]?.content ?? "";
  const history = input.messages.filter((m) => m.role === "user").slice(0, -1).map((m) => m.content);

  const exclude = input.channel === "public" ? excludedDocuments(input.clientHash, await chunkCounts()) : [];
  const retrieval = await retrieve({
    question,
    history,
    solution: input.solution?.slug,
    scope: input.scope,
    filters: input.filters,
    excludeDocuments: exclude,
  });

  const config = advisorConfig();
  const llmConfigured = isConfigured(config);
  let reply: string | null = null;
  let references: string[] = [];
  let guard: GuardResult | null = null;
  let declined = false;
  let error = false;

  if (llmConfigured && input.generate !== false) {
    const site = knowledgeBase(config.includeDraft);
    const system = ragSystemInstructions(renderKnowledge(site.documents));
    const context = contextInstructions(input.solution, input.page);
    const messages = [
      ...input.messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: knowledgeTurn(question, retrieval.chunks, retrieval.insufficient) },
    ];
    const result = await askClaude({ config, system, context, messages });
    if (result.kind === "declined") {
      declined = true;
      reply = "I can't help with that request. I can answer questions about the advisory portfolio, technologies, methodology and vision.";
    } else if (result.kind === "error") {
      error = true;
    } else {
      const ctx = { fingerprints: await fingerprintSet(), sources: retrieval.chunks.map((c) => c.text) };
      const regenerate = async () => {
        const again = await askClaude({ config, system, context: [context, REWRITE_NOTE].filter(Boolean).join("\n\n"), messages });
        return again.kind === "answer" ? extractCitations(again.text).text : null;
      };
      const { text, cited } = extractCitations(result.text);
      guard = await protect(text, ctx, regenerate);
      reply = guard.text;
      const citedChunks = cited.map((n) => retrieval.chunks[n - 1]).filter(Boolean);
      const used = citedChunks.length ? citedChunks : retrieval.insufficient ? [] : retrieval.chunks.slice(0, 3);
      references = guard.status === "withheld" ? [] : [...new Set(used.map((c) => c.publicReference))].slice(0, 4);
      if (input.channel === "public") recordExposure(input.clientHash, used);
    }
  }

  const traceId = newId();
  try {
    await (await indexDb()).query(
      "INSERT INTO answer_traces (id, channel, question, answer, chunk_ids, scores, insufficient, guard, client_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [
        traceId,
        input.channel,
        question.slice(0, 2000),
        reply?.slice(0, 8000) ?? null,
        retrieval.chunks.map((c) => c.id),
        JSON.stringify(retrieval.chunks.map((c) => ({ id: c.id, ...c.scores }))),
        retrieval.insufficient,
        JSON.stringify(guard ? { status: guard.status, findings: guard.findings.map((f) => f.kind) } : { status: llmConfigured ? (declined ? "declined" : error ? "error" : "none") : "no_llm" }),
        input.clientHash,
      ],
    );
  } catch (err) {
    console.warn(`[kb] trace not recorded: ${String(err).slice(0, 120)}`);
  }

  return { reply, references, retrieval, guard, llmConfigured, declined, error, traceId };
}
