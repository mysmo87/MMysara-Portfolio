import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { actor, PLANTED, setupKb } from "./kb-helpers";

/**
 * Runs the core lifecycle against real PostgreSQL + pgvector.
 * Set KB_TEST_PRIVATE_URL and KB_TEST_INDEX_URL to enable (the vector
 * extension must already exist in the index database).
 */
const privateUrl = process.env.KB_TEST_PRIVATE_URL;
const indexUrl = process.env.KB_TEST_INDEX_URL;

describe.skipIf(!privateUrl || !indexUrl)("PostgreSQL provider", () => {
  afterAll(async () => {
    (await import("@/server/kb/jobs")).stopWorker();
    await (await import("@/server/kb/db")).closeDatabases();
  });

  it("runs upload, sanitization, indexing, retrieval and deletion on PostgreSQL", async () => {
    await setupKb({ private: privateUrl!, index: indexUrl! });
    const db = await import("@/server/kb/db");
    for (const sql of [await db.privateDb(), await db.indexDb()]) {
      await sql.exec("TRUNCATE kb_migrations");
    }
    // Start from a clean schema for repeatable runs.
    const priv = await db.privateDb();
    await priv.exec("DROP TABLE IF EXISTS admin_sessions, admin_users, detections, sections, documents, dictionary_entries, jobs, chunk_sources, audit_log, regression_runs, original_files, admin_recovery_codes, admin_login_challenges, kb_migrations CASCADE");
    const idx = await db.indexDb();
    await idx.exec("DROP TABLE IF EXISTS kb_chunks, sensitive_fingerprints, index_meta, answer_traces, kb_migrations CASCADE");
    await db.closeDatabases();
    // Production layout: encrypted originals inside the private database.
    process.env.KB_ORIGINALS_STORAGE = "database";
    await setupKb({ private: privateUrl!, index: indexUrl! });

    const docs = await import("@/server/kb/documents");
    const jobs = await import("@/server/kb/jobs");
    const file = path.join(process.cwd(), "samples", "synthetic", "Valoria_Police_SILVERHAWK_Investigation_Proposal_v3.docx");
    const up = await docs.uploadDocument({ name: "Valoria_Police_SILVERHAWK_Investigation_Proposal_v3.docx", data: readFileSync(file) }, { category: "proposal" }, actor);
    expect(up.ok).toBe(true);
    const stored = await (await db.privateDb()).query<{ data: string }>("SELECT data FROM original_files");
    expect(stored).toHaveLength(1);
    expect(stored[0].data.startsWith("v1:")).toBe(true);
    await jobs.drainJobs();
    let detail = await docs.documentDetail(up.id!, true);
    for (const d of detail.detections.filter((x) => x.status === "needs_decision")) await docs.decideDetection(d.id, "accepted", undefined, actor);
    detail = await docs.documentDetail(up.id!, true);
    for (const s of detail.sections.filter((x) => x.risk === "high")) await docs.updateSection(s.id, { decision: "rejected" }, actor);
    await docs.documentAction(up.id!, "approve", actor, { approveRemaining: true });
    await jobs.drainJobs();
    await docs.documentAction(up.id!, "publish", actor);

    const { retrieve } = await import("@/server/kb/rag/retrieve");
    const r = await retrieve({ question: "How would link analysis and entity resolution help investigators?", scope: "published" });
    expect(r.chunks.length).toBeGreaterThan(0);
    for (const c of r.chunks) for (const p of PLANTED) expect(c.text.toLowerCase().includes(p.toLowerCase())).toBe(false);

    await docs.deleteDocument(up.id!, actor);
    const index = await (await import("@/server/kb/db")).indexDb();
    expect(await index.query("SELECT id FROM kb_chunks")).toHaveLength(0);
    expect(await (await db.privateDb()).query("SELECT key FROM original_files")).toHaveLength(0);
    delete process.env.KB_ORIGINALS_STORAGE;
  }, 120_000);
});
