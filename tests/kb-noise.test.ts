import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildLongProposal, LONG_PROPOSAL_FILENAME, LONG_PROPOSAL_PLANTED } from "./fixtures/long-proposal";
import { actor, setupKb } from "./kb-helpers";

/**
 * Detection noise on a long, realistic proposal: the reviewer workload must
 * stay small while every planted identifier is still removed.
 */
describe("detection noise on long proposals", () => {
  let id = "";
  beforeAll(async () => {
    await setupKb();
    const docs = await import("@/server/kb/documents");
    const jobs = await import("@/server/kb/jobs");
    const up = await docs.uploadDocument({ name: LONG_PROPOSAL_FILENAME, data: await buildLongProposal() }, { category: "proposal" }, actor);
    expect(up.ok).toBe(true);
    id = up.id!;
    await jobs.drainJobs();
  }, 120_000);

  afterAll(async () => {
    (await import("@/server/kb/jobs")).stopWorker();
  });

  it("reports the reviewer workload", async () => {
    const docs = await import("@/server/kb/documents");
    const detail = await docs.documentDetail(id, true);
    const open = detail.detections.filter((d) => d.status === "needs_decision");
    const groups = new Set(open.map((d) => d.group));
    const byText = new Map<string, number>();
    open.forEach((d) => byText.set(`${d.category}:${d.original}`, (byText.get(`${d.category}:${d.original}`) ?? 0) + 1));
    console.info(
      `[noise] sections=${detail.sections.length} detections=${detail.detections.length} needs_decision=${open.length} decision_groups=${groups.size}\n` +
        [...byText.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v}x ${k}`).join("\n"),
    );
    expect(groups.size).toBeLessThanOrEqual(12);
  });

  it("still removes every planted identifier", async () => {
    const docs = await import("@/server/kb/documents");
    const detail = await docs.documentDetail(id, true);
    const sanitized = [
      ...detail.sections.map((s) => `${s.sanitizedPath ?? ""}\n${s.sanitizedText}`),
      JSON.stringify(detail.document.sanitizedMetadata ?? {}),
      detail.document.publicLabel,
    ].join("\n").toLowerCase();
    for (const p of LONG_PROPOSAL_PLANTED) expect(sanitized, p).not.toContain(p.toLowerCase());
  });

  it("does not flag generic proposal terms", async () => {
    const docs = await import("@/server/kb/documents");
    const detail = await docs.documentDetail(id, true);
    const flagged = new Set(detail.detections.map((d) => d.original));
    for (const term of ["Field Operating Centre", "Onshore", "Command Centre", "Proof of Concept", "Data Lake", "Digital Twin", "Control Room", "Steering Committee"]) {
      expect(flagged.has(term), term).toBe(false);
    }
  });
});

describe("grouped and bulk decisions", () => {
  it("applies one decision to every occurrence, learns allowed terms, and redacts the rest in bulk", async () => {
    await setupKb();
    const docs = await import("@/server/kb/documents");
    const jobs = await import("@/server/kb/jobs");
    const { activeDictionary } = await import("@/server/kb/dictionary-store");
    const up = await docs.uploadDocument({ name: LONG_PROPOSAL_FILENAME, data: await buildLongProposal() }, { category: "proposal" }, actor);
    await jobs.drainJobs();
    let detail = await docs.documentDetail(up.id!, true);
    const open = detail.detections.filter((d) => d.status === "needs_decision");
    const halvern = open.filter((d) => d.original === "Halvern Bay");
    expect(halvern.length).toBeGreaterThan(1);

    // One click keeps every occurrence and adds the term to the allow-list.
    const kept = await docs.decideDetection(halvern[0].id, "rejected", undefined, actor, { alwaysAllow: true });
    expect(kept.updated).toBe(halvern.length);
    expect((await activeDictionary()).some((e) => e.category === "allow" && e.term === "Halvern Bay")).toBe(true);
    detail = await docs.documentDetail(up.id!, true);
    expect(detail.sections.some((s) => s.sanitizedText.includes("Halvern Bay"))).toBe(true);

    // Bulk: everything else still open is redacted.
    const bulk = await docs.redactRemaining(up.id!, actor);
    expect(bulk.updated).toBeGreaterThan(0);
    detail = await docs.documentDetail(up.id!, true);
    expect(detail.detections.filter((d) => d.status === "needs_decision")).toHaveLength(0);
    expect(detail.document.status).toBe("pending_review");

    // A new document no longer flags the allowed term.
    const again = await docs.uploadDocument({ name: "Second_" + LONG_PROPOSAL_FILENAME, data: await buildLongProposal(6, 6) }, { category: "proposal" }, actor);
    await jobs.drainJobs();
    const second = await docs.documentDetail(again.id!, true);
    expect(second.detections.some((d) => d.original === "Halvern Bay")).toBe(false);
  }, 180_000);
});
