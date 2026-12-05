import { describe, expect, it } from "vitest";
import { solutionStories, storyFor } from "@/content/solution-stories";
import { solutions } from "@/content/solutions";

const allText = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(allText) : value && typeof value === "object" ? Object.values(value).flatMap(allText) : [];

describe("solution stories (pilots)", () => {
  it("covers only the two pilot pages, each an existing solution", () => {
    expect(solutionStories.map((s) => s.slug)).toEqual(["driver-risk-intelligence", "police-operational-readiness"]);
    for (const s of solutionStories) expect(solutions.some((x) => x.slug === s.slug)).toBe(true);
    expect(storyFor("ghost-company-detection")).toBeUndefined();
  });

  it("Driver Risk: uses the approved wording above the tabs and in the call to action", () => {
    const story = storyFor("driver-risk-intelligence")!;
    expect(story.kind).toBeUndefined();
    expect(story.subtitle).toBeUndefined();
    expect(story.introduction).toBe(
      "I didn’t want to build another score that tells us who has the most violations. I wanted to help drivers understand what to change, and help traffic teams decide where and when to intervene.",
    );
    expect(story.challenge).toBe("Traffic records tell us what happened, but not which driving habits need attention or where traffic teams should act next.");
    expect(story.outcome).toBe(
      "Drivers understand what to change and what they could save. Traffic teams see where and when risks are rising and can assign a timely response.",
    );
    expect(story.tabLabels).toEqual({ "implementation-blueprint": "Evidence & Measurement" });
    expect(story.contact).toEqual({
      heading: "Working on a similar road safety challenge?",
      text: "Let’s talk about what you’re trying to prevent and where to start.",
      email: "eng.mysara09@gmail.com",
    });
  });

  it("Driver Risk: keeps the content guardrails", () => {
    const text = allText(storyFor("driver-risk-intelligence")).join("\n");
    expect(text).not.toMatch(/—/);
    // No implied deployment, achieved results or automated enforcement.
    expect(text).not.toMatch(/\b(deployed|in production|reduced crashes|proven|guaranteed)\b/i);
    expect(text).toMatch(/No automatic penalties or enforcement decisions/);
    expect(text).toMatch(/not evidence of a reduction in crash risk/);
    expect(text).toMatch(/not reported results/);
    expect(text).toMatch(/only where lawful and justified, with accuracy and fairness checks/);
  });

  it("Police Operational Readiness: uses the approved wording above the tabs and in the call to action", () => {
    const story = storyFor("police-operational-readiness")!;
    expect(story.kind).toBe("sections");
    expect(story.subtitle).toBe("From hire to retire");
    expect(story.introduction).toBe(
      "The question I started with was simple: if a police chief or division head has five minutes before a briefing, can they see which unit needs attention and why? And if a critical role is suddenly uncovered, can they tell who’s ready to step in and what it would take to prepare the next person?",
    );
    expect(story.challenge).toBe(
      "Hiring, qualifications, training, and staffing records can tell you a lot about individual officers without telling you whether a unit is ready today or who can cover a critical role tomorrow.",
    );
    expect(story.outcome).toBe(
      "Commanders can see where readiness is slipping, who is qualified to step in, and what training or experience would close the gaps. Officers get a clearer development path from hire to retire.",
    );
    expect(story.tabLabels).toEqual({ "implementation-blueprint": "Evidence & Measurement" });
    expect(story.contact).toEqual({
      heading: "Planning for a critical role that can’t go uncovered?",
      text: "Let’s talk about how to assess readiness and build a qualified backup.",
      email: "eng.mysara09@gmail.com",
    });
  });

  it("Police Operational Readiness: keeps the content guardrails", () => {
    const text = allText(storyFor("police-operational-readiness")).join("\n");
    expect(text).not.toMatch(/—/);
    expect(text).not.toMatch(/\b(deployed|in production|proven|guaranteed|achieved)\b/i);
    for (const required of [
      "No aggregate score can compensate for a missing mandatory requirement",
      "Not yet verified",
      "Not qualified",
      "Sensitive medical information is never exposed",
      "If nobody qualifies, the system says so explicitly",
      "Authorized leaders make all hiring, assignment, and promotion decisions",
      "not automatic selection",
      "using fictional data",
      "No client and no actual personnel data",
      "not reported results",
      "without reducing an officer to a single score",
    ]) {
      expect(text, required).toContain(required);
    }
  });

  it("does not change what the AI Advisor knows", async () => {
    const { allKnowledgeDocuments } = await import("@/server/advisor/knowledge");
    const knowledge = JSON.stringify(allKnowledgeDocuments());
    expect(knowledge).toContain("Driver Risk Intelligence");
    expect(knowledge).toContain("Police Operational Readiness");
    for (const story of solutionStories) {
      for (const phrase of [story.introduction, story.challenge, story.outcome]) expect(knowledge.includes(phrase)).toBe(false);
    }
  });
});
