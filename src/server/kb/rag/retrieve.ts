import { indexDb } from "../db";
import { normalizeText } from "../crypto";
import { cosine, embed, fromPgVector, toPgVector } from "../embed";
import { llmRelevance } from "./rerank";

/**
 * Hybrid retrieval over the public knowledge index: vector similarity
 * (pgvector) + full-text search (PostgreSQL tsvector), fused with
 * reciprocal rank fusion, boosted by solution context and question intent,
 * then diversified with maximal marginal relevance so answers can draw on
 * several documents. Optionally reranked by the language model.
 */

export interface RetrieveOptions {
  question: string;
  history?: string[];
  solution?: string;
  scope: "published" | "all";
  filters?: { solutions?: string[]; domains?: string[]; classification?: string[] };
  excludeDocuments?: string[];
  limit?: number;
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  text: string;
  sectionPath: string;
  publicReference: string;
  evidenceType: string;
  solutions: string[];
  domains: string[];
  classification: string[];
  knowledgeTypes: string[];
  scores: { vector: number; keyword: number; fused: number; final: number };
}

export interface RetrievalResult {
  chunks: RetrievedChunk[];
  insufficient: boolean;
  query: string;
}

interface Row {
  id: string;
  document_id: string;
  text: string;
  section_path: string;
  public_reference: string;
  evidence_type: string;
  solutions: string[];
  domains: string[];
  classification: string[];
  knowledge_types: string[];
  emb: string;
  score: number;
}

const ANAPHORA = /\b(it|this|that|these|those|they|them|its|their|more|elaborate|explain further|details?)\b|هذا|هذه|ذلك|المزيد/i;
const STOP = new Set(
  "what which who how does do is are the a an of to in for on with and or can could would should about tell me please your you our we this that it be".split(" "),
);

const INTENT: { axis: string; re: RegExp }[] = [
  { axis: "technical_architecture", re: /\b(architecture|technical|stack|components?|design|infrastructure|deploy)/i },
  { axis: "data_integration", re: /\b(data|integrat|interface|api|sources?)/i },
  { axis: "artificial_intelligence", re: /\b(ai|machine learning|models?|llm|nlp|vision|artificial)/i },
  { axis: "advanced_analytics", re: /\b(analytic|analysis|methodolog|scoring|forecast)/i },
  { axis: "implementation_methodology", re: /\b(implement|phase|roadmap|deliver|rollout|plan|approach|pilot)/i },
  { axis: "governance", re: /\b(governance|privacy|ethic|compliance|oversight|risk|bias)/i },
  { axis: "business_value", re: /\b(value|benefit|outcome|impact|roi|why)/i },
];

/** Builds a safe OR-query of content words for to_tsquery. */
function tsQuery(text: string): string {
  const words = normalizeText(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w) && /^[\p{L}\p{N}]+$/u.test(w))
    .slice(0, 24);
  return [...new Set(words)].join(" | ");
}

export async function retrieve(opts: RetrieveOptions): Promise<RetrievalResult> {
  const db = await indexDb();
  const limit = opts.limit ?? 6;
  const lastUser = opts.history?.[opts.history.length - 1];
  const query = opts.question.split(/\s+/).length < 9 && ANAPHORA.test(opts.question) && lastUser ? `${lastUser}\n${opts.question}` : opts.question;

  const statuses = opts.scope === "published" ? ["published"] : ["published", "indexed"];
  const where: string[] = ["status = ANY($2)"];
  const params: unknown[] = [null, statuses];
  if (opts.filters?.solutions?.length) {
    params.push(opts.filters.solutions);
    where.push(`solutions && $${params.length}`);
  }
  if (opts.filters?.domains?.length) {
    params.push(opts.filters.domains);
    where.push(`domains && $${params.length}`);
  }
  if (opts.filters?.classification?.length) {
    params.push(opts.filters.classification);
    where.push(`classification && $${params.length}`);
  }
  if (opts.excludeDocuments?.length) {
    params.push(opts.excludeDocuments);
    where.push(`NOT (document_id = ANY($${params.length}))`);
  }
  const cols = "id, document_id, text, section_path, public_reference, evidence_type, solutions, domains, classification, knowledge_types, embedding::text AS emb";

  const [qvec] = await embed([query], "query");
  params[0] = toPgVector(qvec);
  const vectorRows = await db.query<Row>(
    `SELECT ${cols}, 1 - (embedding <=> $1::vector) AS score FROM kb_chunks WHERE ${where.join(" AND ")} ORDER BY embedding <=> $1::vector LIMIT 40`,
    params,
  );

  let keywordRows: Row[] = [];
  const tq = tsQuery(query);
  if (tq) {
    const kParams = [...params];
    kParams[0] = tq;
    keywordRows = await db.query<Row>(
      `SELECT ${cols}, greatest(ts_rank_cd(tsv, to_tsquery('english', $1)), ts_rank_cd(tsv, to_tsquery('simple', $1))) AS score
         FROM kb_chunks WHERE ${where.join(" AND ")} AND (tsv @@ to_tsquery('english', $1) OR tsv @@ to_tsquery('simple', $1))
         ORDER BY score DESC LIMIT 40`,
      kParams,
    );
  }

  const byId = new Map<string, { row: Row; vector: number; keyword: number; rrf: number }>();
  vectorRows.forEach((r, i) => byId.set(r.id, { row: r, vector: Number(r.score), keyword: 0, rrf: 1 / (60 + i + 1) }));
  keywordRows.forEach((r, i) => {
    const entry = byId.get(r.id) ?? { row: r, vector: 0, keyword: 0, rrf: 0 };
    entry.keyword = Number(r.score);
    entry.rrf += 1 / (60 + i + 1);
    byId.set(r.id, entry);
  });

  const intents = INTENT.filter((x) => x.re.test(opts.question)).map((x) => x.axis);
  const candidates = [...byId.values()].map((c) => {
    let boost = 1;
    if (opts.solution && c.row.solutions.includes(opts.solution)) boost += 0.6;
    if (intents.length && c.row.classification.some((a) => intents.includes(a))) boost += 0.25;
    return { ...c, final: c.rrf * boost, emb: fromPgVector(c.row.emb) };
  });

  const bestVector = Math.max(0, ...candidates.map((c) => c.vector));
  const anyKeyword = candidates.some((c) => c.keyword > 0);
  const insufficient = candidates.length === 0 || (bestVector < 0.12 && !anyKeyword) || bestVector < 0.06;

  const pool = candidates.sort((a, b) => b.final - a.final).slice(0, 24);
  // Optional semantic reranking by the language model on the top candidates.
  const head = pool.slice(0, 12);
  const relevance = await llmRelevance(opts.question, head.map((c) => c.row.text)).catch(() => null);
  if (relevance) {
    head.forEach((c, i) => (c.final *= 0.5 + relevance[i] / 2));
    pool.sort((a, b) => b.final - a.final);
  }

  // Maximal marginal relevance for coverage across documents.
  const maxFinal = pool[0]?.final || 1;
  const selected: typeof pool = [];
  while (selected.length < limit && pool.length) {
    let bestIdx = 0;
    let bestScore = -Infinity;
    pool.forEach((c, idx) => {
      const redundancy = selected.length ? Math.max(...selected.map((s) => cosine(s.emb, c.emb))) : 0;
      const sameDoc = selected.filter((s) => s.row.document_id === c.row.document_id).length;
      const score = 0.72 * (c.final / maxFinal) - 0.28 * redundancy - 0.05 * sameDoc;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    selected.push(pool.splice(bestIdx, 1)[0]);
  }
  // Drop weak tail results that add noise.
  const kept = selected.filter((c, i) => i < 2 || c.final >= maxFinal * 0.35);

  return {
    query,
    insufficient,
    chunks: kept.map((c) => ({
      id: c.row.id,
      documentId: c.row.document_id,
      text: c.row.text,
      sectionPath: c.row.section_path,
      publicReference: c.row.public_reference,
      evidenceType: c.row.evidence_type,
      solutions: c.row.solutions,
      domains: c.row.domains,
      classification: c.row.classification,
      knowledgeTypes: c.row.knowledge_types,
      scores: {
        vector: Math.round(c.vector * 1000) / 1000,
        keyword: Math.round(c.keyword * 1000) / 1000,
        fused: Math.round(c.rrf * 10000) / 10000,
        final: Math.round(c.final * 10000) / 10000,
      },
    })),
  };
}
