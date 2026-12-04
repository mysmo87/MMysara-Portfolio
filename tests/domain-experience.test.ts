import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { domains } from "@/content/domains";
import { domainExperiences, type DomainExperience } from "@/content/domain-experience";
import { solutions } from "@/content/solutions";

const LANES = ["sources", "integration", "platform", "analytics", "operations", "governance"];
// Wording that promises outcomes. Allowed only inside quoted external summaries.
const PROMISES = /\b(guarantee[sd]?|ensures?|eliminat\w*|100%|zero (crime|risk|fraud)|will (reduce|prevent|stop|detect)|always (detect|prevent)|fully secure)\b/i;

const ownText = (d: DomainExperience) =>
  [
    d.headline,
    d.overview,
    ...d.challenges.flatMap((c) => [c.title, c.body]),
    d.architecture.title,
    d.architecture.summary,
    ...d.architecture.nodes.flatMap((n) => [n.label, n.detail]),
    ...d.architecture.steps.flatMap((s) => [s.title, s.body]),
    ...d.examples.map((e) => e.relevance),
    ...d.outlook.flatMap((o) => [o.label, ...o.items]),
  ];

describe("domain experience content", () => {
  it("covers every domain, in the same order", () => {
    expect(domainExperiences.map((d) => d.id)).toEqual(domains.map((d) => d.id));
  });

  for (const d of domainExperiences) {
    describe(d.id, () => {
      it("shows 0 to 3 sourced figures, each checked on the publisher's page", () => {
        expect(d.figures.length).toBeLessThanOrEqual(3);
        for (const f of d.figures) {
          expect(f.source.url).toMatch(/^https:\/\//);
          expect(f.source.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(f.value.trim().length).toBeGreaterThan(0);
        }
      });

      it("has four challenges and three outlook horizons", () => {
        expect(d.challenges).toHaveLength(4);
        expect(d.outlook.map((o) => o.id)).toEqual(["now", "next", "later"]);
        for (const o of d.outlook) expect(o.items.length).toBeGreaterThanOrEqual(2);
      });

      it("has a consistent architecture: unique nodes, valid flows and steps, every lane used", () => {
        const ids = d.architecture.nodes.map((n) => n.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const n of d.architecture.nodes) expect(LANES).toContain(n.lane);
        expect(new Set(d.architecture.nodes.map((n) => n.lane)).size).toBe(LANES.length);
        const flows = new Set(d.architecture.flows.map((f) => `${f.from}>${f.to}`));
        for (const f of d.architecture.flows) {
          expect(ids, `${f.from}>${f.to}`).toContain(f.from);
          expect(ids, `${f.from}>${f.to}`).toContain(f.to);
        }
        expect(d.architecture.steps.length).toBeGreaterThanOrEqual(4);
        for (const s of d.architecture.steps) {
          for (const n of s.nodes) expect(ids, `${s.title}: ${n}`).toContain(n);
          for (const f of s.flows) expect(flows.has(f), `${s.title}: ${f}`).toBe(true);
        }
      });

      it("references only existing solutions from this domain", () => {
        const own = new Set(solutions.filter((s) => s.domain === d.id).map((s) => s.slug));
        const refs = [...d.architecture.nodes.flatMap((n) => n.solutions ?? []), ...d.examples.flatMap((e) => e.solutions)];
        for (const r of refs) expect(own.has(r), r).toBe(true);
      });

      it("credits any photograph and ships the file", () => {
        if (!d.photo) return;
        expect(existsSync(path.join(process.cwd(), "public", d.photo.src))).toBe(true);
        expect(d.photo.alt.length).toBeGreaterThan(10);
        for (const v of [d.photo.credit.author, d.photo.credit.license, d.photo.credit.licenseUrl, d.photo.credit.page]) expect(v.length).toBeGreaterThan(2);
        expect(d.photo.credit.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      });

      it("sources every external example", () => {
        for (const e of d.examples) {
          expect(e.source.url).toMatch(/^https:\/\//);
          expect(e.publisher.length).toBeGreaterThan(0);
        }
      });

      it("makes no promises about outcomes and uses no em dashes", () => {
        for (const t of ownText(d)) {
          expect(PROMISES.test(t), t).toBe(false);
          expect(t.includes("—"), t).toBe(false);
        }
        for (const e of d.examples) expect(e.summary.includes("—"), e.summary).toBe(false);
      });
    });
  }
});
