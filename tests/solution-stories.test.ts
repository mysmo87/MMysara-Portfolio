import { describe, expect, it } from "vitest";
import { solutionStories, storyFor } from "@/content/solution-stories";
import { solutions } from "@/content/solutions";

const allText = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(allText) : value && typeof value === "object" ? Object.values(value).flatMap(allText) : [];

describe("solution stories (pilot)", () => {
  it("covers only the Driver Risk Intelligence pilot, for an existing solution", () => {
    expect(solutionStories.map((s) => s.slug)).toEqual(["driver-risk-intelligence"]);
    for (const s of solutionStories) expect(solutions.some((x) => x.slug === s.slug)).toBe(true);
    expect(storyFor("police-operational-readiness")).toBeUndefined();
  });

  it("uses the approved wording above the tabs and in the call to action", () => {
    const story = storyFor("driver-risk-intelligence")!;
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

  it("keeps the content guardrails", () => {
    const text = allText(storyFor("driver-risk-intelligence")).join("\n");
    expect(text).not.toMatch(/—/);
    // No implied deployment, achieved results or automated enforcement.
    expect(text).not.toMatch(/\b(deployed|in production|reduced crashes|proven|guaranteed)\b/i);
    expect(text).toMatch(/No automatic penalties or enforcement decisions/);
    expect(text).toMatch(/not evidence of a reduction in crash risk/);
    expect(text).toMatch(/not reported results/);
    expect(text).toMatch(/only where lawful and justified, with accuracy and fairness checks/);
  });

  it("does not change what the AI Advisor knows", async () => {
    const { allKnowledgeDocuments } = await import("@/server/advisor/knowledge");
    const knowledge = JSON.stringify(allKnowledgeDocuments());
    expect(knowledge).toContain("Driver Risk Intelligence");
    const story = storyFor("driver-risk-intelligence")!;
    for (const phrase of [story.introduction, story.challenge, story.outcome, story.evidence.prototype]) {
      expect(knowledge.includes(phrase)).toBe(false);
    }
  });
});
