import { solutions } from "@/content/solutions";
import { advisorConfig, isConfigured } from "@/server/advisor/config";
import { COVERAGE_GROUPS } from "./classify/knowledge";
import { normalizeText } from "./crypto";
import { indexDb, indexEmbeddingStatus, privateDb } from "./db";
import { CATEGORIES, type EntityCategory } from "./sanitize/categories";

export async function dashboard() {
  const db = await privateDb();
  const index = await indexDb();

  const statusRows = await db.query<{ status: string; n: number }>("SELECT status, count(*)::int AS n FROM documents GROUP BY status");
  const count = (...s: string[]) => statusRows.filter((r) => s.includes(r.status)).reduce((n, r) => n + r.n, 0);

  const chunkRows = await index.query<{ status: string; n: number }>("SELECT status, count(*)::int AS n FROM kb_chunks GROUP BY status");
  const detRows = await db.query<{ category: EntityCategory; status: string; n: number }>(
    "SELECT category, status, count(*)::int AS n FROM detections GROUP BY category, status",
  );
  const byCategory: Record<string, number> = {};
  detRows.forEach((r) => (byCategory[CATEGORIES[r.category]?.label ?? r.category] = (byCategory[CATEGORIES[r.category]?.label ?? r.category] ?? 0) + r.n));

  const coverageRows = await index.query<{ solutions: string[]; knowledge_types: string[] }>("SELECT solutions, knowledge_types FROM kb_chunks");
  const coverage = solutions.map((s) => {
    const relevant = coverageRows.filter((r) => r.solutions.includes(s.slug));
    const group = (g: keyof typeof COVERAGE_GROUPS) => relevant.filter((r) => r.knowledge_types.some((k) => (COVERAGE_GROUPS[g] as readonly string[]).includes(k))).length;
    const cells = { business: group("business"), technical: group("technical"), implementation: group("implementation") };
    const level = (n: number) => (n >= 3 ? "sufficient" : n >= 1 ? "limited" : "gap");
    return {
      slug: s.slug,
      name: s.name,
      domain: s.domain,
      total: relevant.length,
      business: { count: cells.business, level: level(cells.business) },
      technical: { count: cells.technical, level: level(cells.technical) },
      implementation: { count: cells.implementation, level: level(cells.implementation) },
    };
  });
  const gaps = coverage
    .flatMap((c) => (["business", "technical", "implementation"] as const).filter((g) => c[g].level !== "sufficient").map((g) => `${c.name}: ${g} knowledge ${c[g].level === "gap" ? "missing" : "limited"}`))
    .slice(0, 40);

  const traces = await index.query<{ question: string; insufficient: boolean; guard: { status?: string }; scores: { final?: number; vector?: number }[]; rating: string | null; channel: string; at: Date }>(
    "SELECT question, insufficient, guard, scores, rating, channel, at FROM answer_traces WHERE at > now() - interval '90 days' ORDER BY at DESC LIMIT 2000",
  );
  const publicTraces = traces.filter((t) => t.channel === "public");
  const faqMap = new Map<string, { question: string; count: number }>();
  for (const t of publicTraces) {
    const key = normalizeText(t.question);
    const entry = faqMap.get(key) ?? { question: t.question, count: 0 };
    entry.count++;
    faqMap.set(key, entry);
  }
  const answered = traces.filter((t) => !t.insufficient).length;
  const topScores = traces.map((t) => t.scores?.[0]?.vector ?? 0).filter((n) => n > 0);
  const guardStatuses = traces.map((t) => t.guard?.status).filter((s) => s === "redacted" || s === "withheld" || s === "regenerated");

  const lastDoc = await db.query<{ at: Date | null }>("SELECT max(updated_at) AS at FROM documents");
  const lastChunk = await index.query<{ at: Date | null }>("SELECT max(updated_at) AS at FROM kb_chunks");
  const lastRun = await db.query<{ at: Date; passed: number; failed: number }>("SELECT at, passed, failed FROM regression_runs ORDER BY at DESC LIMIT 1");
  const failedDocs = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM documents WHERE status = 'failed' OR error LIKE 'Indexing stopped%'");

  return {
    totals: {
      documents: statusRows.reduce((n, r) => n + r.n, 0),
      approved: count("approved", "indexed", "published"),
      published: count("published"),
      pendingReview: count("sanitization_required", "pending_review"),
      processing: count("uploaded", "processing"),
      rejected: count("rejected"),
      archived: count("archived"),
      failed: count("failed"),
    },
    chunks: {
      indexed: chunkRows.find((r) => r.status === "indexed")?.n ?? 0,
      published: chunkRows.find((r) => r.status === "published")?.n ?? 0,
    },
    detections: {
      total: detRows.reduce((n, r) => n + r.n, 0),
      unresolved: detRows.filter((r) => r.status === "needs_decision").reduce((n, r) => n + r.n, 0),
      byCategory,
    },
    coverage,
    gaps,
    faqs: [...faqMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
    unanswered: traces.filter((t) => t.insufficient).slice(0, 10).map((t) => ({ question: t.question, at: new Date(t.at).toISOString(), channel: t.channel })),
    retrieval: {
      questions: traces.length,
      answered,
      insufficientRate: traces.length ? Math.round(((traces.length - answered) / traces.length) * 100) : 0,
      averageTopSimilarity: topScores.length ? Math.round((topScores.reduce((a, b) => a + b, 0) / topScores.length) * 1000) / 1000 : 0,
      approvedAnswers: traces.filter((t) => t.rating === "approved").length,
      rejectedAnswers: traces.filter((t) => t.rating === "rejected").length,
    },
    sanitizationFailures: {
      processingOrIndexing: failedDocs[0]?.n ?? 0,
      guardInterventions: guardStatuses.length,
      withheld: guardStatuses.filter((s) => s === "withheld").length,
    },
    lastRegression: lastRun[0] ? { at: new Date(lastRun[0].at).toISOString(), passed: lastRun[0].passed, failed: lastRun[0].failed } : null,
    lastUpdate: [lastDoc[0]?.at, lastChunk[0]?.at].filter(Boolean).map((d) => new Date(d as Date).toISOString()).sort().pop() ?? null,
    embedding: await indexEmbeddingStatus(),
    llmConfigured: isConfigured(advisorConfig()),
  };
}
