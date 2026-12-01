import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { zipSync, strToU8 } from "fflate";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actor, PLANTED, setupKb } from "./kb-helpers";

type Docs = typeof import("@/server/kb/documents");
let docs: Docs;
let jobs: typeof import("@/server/kb/jobs");
let db: typeof import("@/server/kb/db");
const SAMPLES = path.join(process.cwd(), "samples", "synthetic");
const ids: Record<string, string> = {};

const lower = (s: string) => s.toLowerCase();
function assertNoPlanted(text: string, where: string) {
  for (const p of PLANTED) expect(lower(text).includes(lower(p)), `${where} contains "${p}"`).toBe(false);
}

/** Accepts open detections and rejects high-risk sections, as a reviewer would. */
async function reviewAndApprove(id: string) {
  let detail = await docs.documentDetail(id, true);
  for (const d of detail.detections.filter((x) => x.status === "needs_decision")) await docs.decideDetection(d.id, "accepted", undefined, actor);
  detail = await docs.documentDetail(id, true);
  for (const s of detail.sections.filter((x) => x.risk === "high")) await docs.updateSection(s.id, { decision: "rejected" }, actor);
  await docs.documentAction(id, "approve", actor, { approveRemaining: true });
  await jobs.drainJobs();
}

beforeAll(async () => {
  await setupKb();
  docs = await import("@/server/kb/documents");
  jobs = await import("@/server/kb/jobs");
  db = await import("@/server/kb/db");
  for (const f of readdirSync(SAMPLES)) {
    const r = await docs.uploadDocument({ name: f, data: readFileSync(path.join(SAMPLES, f)) }, { category: "proposal" }, actor);
    expect(r.ok, `${f}: ${r.errors.join(" ")}`).toBe(true);
    ids[f.split(".").pop() === "pdf" && f.startsWith("Scanned") ? "scanned" : f.split(".").pop()!] = r.id!;
  }
  await jobs.drainJobs();
}, 240_000);

afterAll(async () => {
  jobs.stopWorker();
  await db.closeDatabases();
});

describe("ingestion and sanitization", () => {
  it("extracts and sanitizes every supported format, including OCR for scanned PDFs", async () => {
    const list = await docs.listDocuments(true);
    expect(list).toHaveLength(7);
    for (const d of list) expect(["sanitization_required", "pending_review"], `${d.originalName}: ${d.error}`).toContain(d.status);
    const scanned = await docs.documentDetail(ids.scanned, true);
    expect(scanned.document.ocrUsed).toBe(true);
    expect(scanned.sections.map((s) => s.sanitizedText).join(" ")).toMatch(/flood/i);
  });

  it("detects customer, partner, people, project, reference, commercial, infrastructure and credential entities", async () => {
    const detail = await docs.documentDetail(ids.docx, true);
    const categories = new Set(detail.detections.map((d) => d.category));
    for (const c of ["law_enforcement_org", "partner_org", "person", "project_name", "contract_reference", "commercial", "hostname", "ip_address", "credential", "contact_email", "contact_phone", "url"]) {
      expect(categories, c).toContain(c);
    }
    expect(detail.document.flags.join(" ")).toMatch(/marked confidential/);
    expect(detail.sections.some((s) => s.risk === "high")).toBe(true);
  });

  it("never leaves a planted identifier in sanitized sections, headings, metadata or labels", async () => {
    for (const d of await docs.listDocuments(true)) {
      const detail = await docs.documentDetail(d.id, false);
      assertNoPlanted(detail.document.publicLabel, `${d.originalName} label`);
      assertNoPlanted(JSON.stringify(detail.document.sanitizedMetadata), `${d.originalName} metadata`);
      for (const s of detail.sections) assertNoPlanted(`${s.sanitizedPath}\n${s.sanitizedText}`, `${d.originalName} section ${s.ordinal}`);
      expect(detail.document.originalName).toBeNull();
    }
  });

  it("rejects edits that reintroduce confidential terms", async () => {
    const detail = await docs.documentDetail(ids.md, true);
    const section = detail.sections[1];
    await expect(docs.updateSection(section.id, { sanitizedText: `${section.sanitizedText} Delivered for Valoria.` }, actor)).rejects.toThrow(/confidential/);
    await expect(docs.updateSection(section.id, { sanitizedText: `${section.sanitizedText} Contact x@y.example.` }, actor)).rejects.toThrow(/sensitive patterns/);
  });
});

describe("approval, indexing and retrieval", () => {
  it("indexes only approved sections and publishes on request", async () => {
    await reviewAndApprove(ids.docx);
    expect((await docs.listDocuments(false)).find((d) => d.id === ids.docx)?.status).toBe("indexed");
    const index = await db.indexDb();
    const rows = await index.query<{ status: string; text: string; public_reference: string }>("SELECT status, text, public_reference FROM kb_chunks WHERE document_id = $1", [ids.docx]);
    expect(rows.length).toBeGreaterThan(3);
    expect(rows.every((r) => r.status === "indexed")).toBe(true);
    for (const r of rows) assertNoPlanted(`${r.public_reference}\n${r.text}`, "chunk");
    expect(rows.map((r) => r.text).join(" ")).not.toMatch(/commercial details removed|Payment terms/);

    const { retrieve } = await import("@/server/kb/rag/retrieve");
    expect((await retrieve({ question: "How does entity resolution support investigations?", scope: "published" })).chunks).toHaveLength(0);
    await docs.documentAction(ids.docx, "publish", actor);
    const published = await retrieve({ question: "How does entity resolution support investigations?", scope: "published" });
    expect(published.chunks.length).toBeGreaterThan(0);
    expect(published.insufficient).toBe(false);
    expect(published.chunks[0].publicReference).toMatch(/·/);
  });

  it("combines knowledge from several documents and prioritises solution context", async () => {
    await reviewAndApprove(ids.md);
    await docs.documentAction(ids.md, "publish", actor);
    await reviewAndApprove(ids.pdf);
    await docs.documentAction(ids.pdf, "publish", actor);
    const { retrieve } = await import("@/server/kb/rag/retrieve");
    const broad = await retrieve({ question: "What implementation approach and governance do these intelligence solutions use?", scope: "published", limit: 6 });
    expect(new Set(broad.chunks.map((c) => c.documentId)).size).toBeGreaterThanOrEqual(2);
    const scoped = await retrieve({ question: "What is the methodology?", scope: "published", solution: "digital-forensics-intelligence" });
    expect(scoped.chunks[0].solutions).toContain("digital-forensics-intelligence");
    const unrelated = await retrieve({ question: "Recipe for chocolate cake with vanilla frosting", scope: "published" });
    expect(unrelated.insufficient).toBe(true);
  });

  it("supports versions and archives the superseded version on publish", async () => {
    const original = readFileSync(path.join(SAMPLES, "Valoria_Digital_Forensics_Notes.md"), "utf8");
    const v2 = await docs.uploadDocument({ name: "Valoria_Digital_Forensics_Notes_v2.md", data: Buffer.from(`${original}\n\n## Quality Assurance\n\nPeer review of findings is mandatory before reporting.\n`) }, { category: "proposal", replacesDocumentId: ids.md }, actor);
    expect(v2.ok).toBe(true);
    await jobs.drainJobs();
    const detail = await docs.documentDetail(v2.id!, true);
    expect(detail.document.version).toBe(2);
    expect(detail.versions).toHaveLength(2);
    await reviewAndApprove(v2.id!);
    await docs.documentAction(v2.id!, "publish", actor);
    expect((await docs.listDocuments(false)).find((d) => d.id === ids.md)?.status).toBe("archived");
    const rows = await (await db.indexDb()).query("SELECT id FROM kb_chunks WHERE document_id = $1", [ids.md]);
    expect(rows).toHaveLength(0);
  });
});

describe("output protection and regression", () => {
  it("blocks confidential names, filenames and sensitive patterns in generated answers", async () => {
    const { protect } = await import("@/server/kb/rag/guard");
    const { fingerprintSet } = await import("@/server/kb/rag/index-store");
    const ctx = { fingerprints: await fingerprintSet(), sources: [] };
    for (const leak of ["Valoria National Police", "Colonel Daniel Okafor", "Project SILVERHAWK", "Kestrel Systems Integration LLC", "VNP"]) {
      const r = await protect(`This was delivered for ${leak} last year.`, ctx);
      expect(r.status, leak).not.toBe("clean");
      expect(r.text.toLowerCase()).not.toContain(leak.toLowerCase());
    }
    const file = await protect("Source: Valoria_Police_SILVERHAWK_Investigation_Proposal_v3.docx", ctx);
    expect(file.status).not.toBe("clean");
    const regen = await protect("It was built for Valoria National Police.", ctx, async () => "It was built for a law enforcement organization.");
    expect(regen.status).toBe("regenerated");
    const clean = await protect("Entity resolution merges duplicate records before link analysis.", ctx);
    expect(clean.status).toBe("clean");
  });

  it("runs the confidentiality regression suite without failures", async () => {
    const { runRegression } = await import("@/server/kb/rag/regression");
    const { results } = await runRegression(actor, { useLlm: false });
    const failed = results.filter((r) => r.status === "fail");
    expect(failed, JSON.stringify(failed)).toHaveLength(0);
    expect(results.filter((r) => r.status === "pass").length).toBeGreaterThanOrEqual(5);
  });

  it("produces dashboard metrics and a coverage matrix for all 17 solutions", async () => {
    const { dashboard } = await import("@/server/kb/dashboard");
    const d = await dashboard();
    expect(d.coverage).toHaveLength(17);
    expect(d.totals.published).toBeGreaterThanOrEqual(3);
    expect(d.chunks.published).toBeGreaterThan(0);
    expect(d.coverage.find((c) => c.slug === "intelligent-investigation-management")!.total).toBeGreaterThan(0);
  });
});

describe("deletion and file validation", () => {
  it("deleting a document removes its chunks, fingerprints, private records and original file", async () => {
    const index = await db.indexDb();
    const before = await index.query("SELECT id FROM kb_chunks WHERE document_id = $1", [ids.pdf]);
    expect(before.length).toBeGreaterThan(0);
    await docs.deleteDocument(ids.pdf, actor);
    expect(await index.query("SELECT id FROM kb_chunks WHERE document_id = $1", [ids.pdf])).toHaveLength(0);
    expect(await index.query("SELECT hash FROM sensitive_fingerprints WHERE document_id = $1", [ids.pdf])).toHaveLength(0);
    const priv = await db.privateDb();
    expect(await priv.query("SELECT id FROM sections WHERE document_id = $1", [ids.pdf])).toHaveLength(0);
    expect(existsSync(path.join(process.env.KB_DATA_DIR!, "private", "originals", `${ids.pdf}.enc`))).toBe(false);
  });

  it("rejects macros, malware signatures, disguised files and archive bombs", async () => {
    const { validateUpload } = await import("@/server/kb/ingest/validate");
    const eicar = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"].join("");
    expect((await validateUpload("notes.txt", Buffer.from(eicar))).ok).toBe(false);
    expect((await validateUpload("report.pdf", Buffer.from("not a pdf"))).ok).toBe(false);
    expect((await validateUpload("tool.exe", Buffer.from("MZ"))).ok).toBe(false);
    const macro = Buffer.from(zipSync({ "[Content_Types].xml": strToU8("<x/>"), "word/document.xml": strToU8("<w/>"), "word/vbaProject.bin": strToU8("macro") }));
    expect((await validateUpload("macro.docx", macro)).errors.join(" ")).toMatch(/macros/);
    const bomb = Buffer.from(zipSync({ "[Content_Types].xml": strToU8("<x/>"), "word/document.xml": new Uint8Array(30_000_000) }, { level: 9 }));
    expect((await validateUpload("bomb.docx", bomb)).errors.join(" ")).toMatch(/compression ratio|too large/);
    const js = Buffer.from("%PDF-1.7\n1 0 obj << /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n%%EOF");
    expect((await validateUpload("active.pdf", js)).errors.join(" ")).toMatch(/JavaScript/);
  });
});
