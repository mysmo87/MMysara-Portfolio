import { describe, expect, it } from "vitest";
import { buildAdvisorActions } from "@/server/advisor/actions";
import { allKnowledgeDocuments, knowledgeBase } from "@/server/advisor/knowledge";
import { contextInstructions } from "@/server/advisor/prompt";
import { advisorRequestSchema } from "@/server/advisor/validate";

describe("page-aware advisor", () => {
  it("accepts known domain and tab ids and rejects anything else", () => {
    const msg = [{ role: "user" as const, content: "Hello" }];
    expect(advisorRequestSchema.safeParse({ messages: msg, domain: "borders", tab: "architecture" }).success).toBe(true);
    expect(advisorRequestSchema.safeParse({ messages: msg, domain: "atlantis" }).success).toBe(false);
    expect(advisorRequestSchema.safeParse({ messages: msg, domain: "borders", tab: "secrets" }).success).toBe(false);
  });

  it("describes the page and open tab to the model, and labels external examples", () => {
    const text = contextInstructions(undefined, { domainId: "crisis", domainName: "Crisis & Emergency Management", tab: "global-practice" })!;
    expect(text).toContain("domain:crisis");
    expect(text).toContain("Global Practice");
    expect(text).toMatch(/never present them as the site owner's work/);
  });

  it("builds links only to pages that exist, at most four", () => {
    const reply = "Ghost Company Detection and Intelligent Passenger Pre-Clearance both help. Crisis & Emergency Management is related. See https://evil.example/x.";
    const actions = buildAdvisorActions({ reply, domain: "borders", tab: "challenges" });
    expect(actions.length).toBeLessThanOrEqual(4);
    expect(actions.map((a) => a.href)).toEqual(
      expect.arrayContaining(["/solutions/ghost-company-detection", "/solutions/intelligent-passenger-pre-clearance", "/domains/borders#architecture"]),
    );
    for (const a of actions) expect(a.href).toMatch(/^\/(domains|solutions)\//);
    expect(actions.some((a) => a.href.includes("evil"))).toBe(false);
  });

  it("does not suggest the section the visitor is already reading", () => {
    const actions = buildAdvisorActions({ reply: "General answer.", domain: "policing", tab: "architecture" });
    expect(actions.some((a) => a.href.endsWith("#architecture"))).toBe(false);
    expect(actions.some((a) => a.href === "/domains/policing#global-practice")).toBe(true);
  });

  it("keeps draft domain pages out of the advisor until approved", () => {
    const pages = allKnowledgeDocuments().filter((d) => d.id.startsWith("domain-page:"));
    expect(pages).toHaveLength(6);
    const live = knowledgeBase(false).documents.filter((d) => d.id.startsWith("domain-page:"));
    expect(live.every((d) => d.status === "approved")).toBe(true);
    const review = knowledgeBase(true).documents.filter((d) => d.id.startsWith("domain-page:"));
    expect(review).toHaveLength(6);
    expect(review[0].body).toMatch(/published by other organizations/);
  });
});
