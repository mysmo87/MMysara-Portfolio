import { describe, expect, it } from "vitest";
import { deliveryRegions } from "@/content/delivery-network";
import worldDots from "@/content/generated/world-dots.json";
import { domains } from "@/content/domains";
import { methodology } from "@/content/methodology";
import { navigation } from "@/content/navigation";
import { solutions } from "@/content/solutions";
import { layers, technologies } from "@/content/technologies";

describe("content integrity", () => {
  it("has 17 solutions across 6 domains with unique slugs", () => {
    expect(solutions).toHaveLength(17);
    expect(domains).toHaveLength(6);
    expect(new Set(solutions.map((s) => s.slug)).size).toBe(17);
    for (const d of domains) expect(solutions.some((s) => s.domain === d.id)).toBe(true);
    expect(solutions.map((s) => s.number)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
  });

  it("gives every solution all four detail sections", () => {
    for (const s of solutions) {
      expect(s.overview.value.length).toBeGreaterThan(0);
      expect(s.underTheHood.dataSources.length).toBeGreaterThan(0);
      expect(s.blueprint.approach.length).toBeGreaterThan(0);
      expect(s.blueprint.humanOversight.length).toBeGreaterThan(0);
      expect(s.advisorPrompts.length).toBeGreaterThan(0);
    }
  });

  it("matches the six technology layers and their vendors", () => {
    const counts = Object.fromEntries(layers.map((l) => [l.id, technologies.filter((t) => t.layer === l.id).length]));
    expect(counts).toEqual({ L01: 2, L02: 5, L03: 4, L04: 2, L05: 2, L06: 3 });
  });

  it("links technologies only to existing solutions", () => {
    const slugs = new Set(solutions.map((s) => s.slug));
    for (const t of technologies) {
      if (t.relevantSolutions === "all") continue;
      for (const slug of t.relevantSolutions) expect(slugs.has(slug), `${t.id} -> ${slug}`).toBe(true);
    }
  });

  it("maps every delivery region to visible map dots", () => {
    expect(deliveryRegions.map((r) => r.id)).toEqual(["gcc", "egypt-africa", "india", "apac", "europe"]);
    const codes = new Set((worldDots.dots as [number, number, string][]).map((d) => d[2]));
    for (const r of deliveryRegions) expect(r.countries.some((c) => codes.has(c))).toBe(true);
  });

  it("has seven methodology stages and ten menu destinations", () => {
    expect(methodology).toHaveLength(7);
    expect(navigation.map((n) => n.label)).toEqual([
      "Home",
      "My Vision",
      "Operational Domains",
      "Solution Portfolio",
      "Technology Ecosystem",
      "Global Delivery Network",
      "Execution Strategy",
      "Build Your AI Strategy",
      "Ask My AI Advisor",
      "Get in Touch",
    ]);
  });
});

describe("draft labels", () => {
  // "Draft for approval" is preview wording: shown on staging, hidden on the public static site.
  const brandWith = async (staticExport: string | undefined) => {
    const { vi } = await import("vitest");
    vi.resetModules();
    const previous = process.env.NEXT_PUBLIC_STATIC_EXPORT;
    if (staticExport === undefined) delete process.env.NEXT_PUBLIC_STATIC_EXPORT;
    else process.env.NEXT_PUBLIC_STATIC_EXPORT = staticExport;
    try {
      return (await import("@/content/brand")).brand;
    } finally {
      if (previous === undefined) delete process.env.NEXT_PUBLIC_STATIC_EXPORT;
      else process.env.NEXT_PUBLIC_STATIC_EXPORT = previous;
      vi.resetModules();
    }
  };

  it("shows them on the server (staging) build", async () => {
    expect((await brandWith(undefined)).showDraftLabels).toBe(true);
  });

  it("hides them on the public static build", async () => {
    expect((await brandWith("true")).showDraftLabels).toBe(false);
  });
});
