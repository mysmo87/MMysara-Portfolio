import { describe, expect, it } from "vitest";
import { solutionStories, storyFor } from "@/content/solution-stories";
import { BRIEF_CONTACT_TEXT, BRIEF_STATUS, briefStories } from "@/content/solution-stories-rollout";
import { solutions } from "@/content/solutions";

const allText = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(allText) : value && typeof value === "object" ? Object.values(value).flatMap(allText) : [];

describe("solution stories (pilots)", () => {
  it("covers only the two pilot pages, each an existing solution", () => {
    expect(solutionStories.map((s) => s.slug)).toEqual(["driver-risk-intelligence", "police-operational-readiness"]);
    for (const s of solutionStories) expect(solutions.some((x) => x.slug === s.slug)).toBe(true);
    expect(storyFor("driver-risk-intelligence")).toBe(solutionStories[0]);
    expect(storyFor("police-operational-readiness")).toBe(solutionStories[1]);
    expect(storyFor("not-a-solution")).toBeUndefined();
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
    for (const story of [...solutionStories, ...briefStories]) {
      for (const phrase of [story.introduction, story.challenge, story.outcome, story.contact.heading]) expect(knowledge.includes(phrase)).toBe(false);
    }
    for (const story of briefStories) {
      for (const phrase of [...story.overview.scenario, ...story.hood.principles, ...story.pilot]) expect(knowledge.includes(phrase), phrase).toBe(false);
    }
    expect(knowledge.includes(BRIEF_STATUS)).toBe(false);
  });
});

/* Rollout: the remaining 15 pages ------------------------------------------- */

// Approved copy for preview: [slug, opening, challenge, intended outcome, contact heading].
const APPROVED: [string, string, string, string, string][] = [
  [
    "intelligent-investigation-management",
    "The question I start with is this: can a supervisor tell which case needs attention, what evidence supports the next step, and who owns it before the case review starts?",
    "Case notes, evidence records, and tasks may be tracked in different systems. Supervisors spend the review reconstructing the case instead of moving it forward.",
    "Investigators and supervisors can review the case narrative, open questions, and evidence together before approving the next action.",
    "Working to make case reviews faster without weakening evidence controls?",
  ],
  [
    "digital-forensics-intelligence",
    "Here’s what I’d want to know: when digital evidence arrives from several sources, can an examiner build a defensible timeline without losing track of where each item came from?",
    "Forensic tools can produce separate reports with inconsistent timestamps, duplicate artifacts, and different formats. The examiner still has to reconcile them.",
    "Examiners can review a source-linked timeline, see where the records disagree, and document why a finding is supported.",
    "Need to connect forensic findings without breaking traceability?",
  ],
  [
    "child-protection-exploitation-intelligence",
    "The question I’d ask is this: when an urgent safeguarding referral reaches a specialist team, can they see what needs action without exposing sensitive material to everyone on the case?",
    "Referrals and updates can arrive through different authorized channels and may be incomplete or duplicative. Wider sharing is not a safe answer.",
    "Specialist teams can prioritize review, coordinate safeguarding actions, and track who owns the next step with tightly restricted access.",
    "Designing a safer way to coordinate sensitive safeguarding referrals?",
  ],
  [
    "cyber-financial-crime-intelligence",
    "The question I start with is this: when a cyber incident and suspicious transactions appear in separate queues, can authorized analysts tell whether the evidence supports investigating them together?",
    "Incident tickets, payment records, and fraud alerts can tell different pieces of the story without showing which connections are reliable.",
    "Defensive teams can assemble a source-linked view of suspected loss, prioritize review, and hand off findings with evidence and uncertainty intact.",
    "Trying to connect defensive cyber investigations and financial casework?",
  ],
  [
    "narcotics-chemical-profiling",
    "Here’s what I’d want to know: when two lab profiles look similar, can a forensic chemist see whether that resemblance survives quality checks and expert review?",
    "Reference sets, instrument variation, and sample quality can affect similarity. A visual match alone does not prove a common origin.",
    "Chemists can prioritize profiles for comparison and explain why a similarity is worth further examination without overstating it.",
    "Need to evaluate forensic similarity with defensible lab controls?",
  ],
  [
    "ghost-company-detection",
    "The question I’d ask is this: which registered businesses warrant a closer look, and what evidence would distinguish ordinary administrative gaps from a real inconsistency?",
    "Registries and licensing records may be incomplete or out of date. Shared addresses and gaps in filings can have legitimate explanations.",
    "Reviewers can prioritize entity verification using explainable discrepancies without treating a flag as proof of wrongdoing.",
    "Looking to improve company verification without creating avoidable referrals?",
  ],
  [
    "intelligent-passenger-pre-clearance",
    "The question I start with is this: before a traveler arrives, can authorized staff separate cases that are ready for routine processing from those that need a document check?",
    "Incomplete or conflicting records often become visible at the point of arrival, where staff have less time to resolve them.",
    "Authorized staff can see what needs verification earlier and route exceptions for timely human review.",
    "Working to resolve document exceptions before they reach the arrivals queue?",
  ],
  [
    "passenger-flow-resource-optimization",
    "Here’s what I’d want to know: if arrivals bunch up in the next hour, can a duty manager see where a queue will build and which staffing option is feasible?",
    "Flight plans show expected arrivals, but passenger waves, staffing constraints, and processing times can change faster than a static roster.",
    "Teams can anticipate queues, compare feasible staffing or gate options, and understand the likely effect before acting.",
    "Trying to decide where to add capacity before the queue forms?",
  ],
  [
    "open-source-intelligence-immigration",
    "The question I’d ask is this: can an authorized reviewer verify a specific claim against credible public records without treating an online match as proof of identity or intent?",
    "Public material is often stale, ambiguous, or out of context. A weak match can create an unfair or costly referral.",
    "Reviewers can verify narrowly defined claims using attributable sources, record uncertainty, and close unsupported leads.",
    "Need a defensible way to verify public-source claims without turning them into risk scores?",
  ],
  [
    "airport-digital-twin",
    "The question I start with is this: before changing an arrivals configuration, can airport teams see whether it removes a bottleneck or just moves it downstream?",
    "A local change can improve one queue while crowding another. Live dashboards show the current state but do not answer what might happen under a different plan.",
    "Operators can compare configurations in a calibrated model before deciding whether to trial one in the terminal.",
    "Want to test a terminal change before trying it live?",
  ],
  [
    "judicial-case-duration-prediction",
    "Here’s what I’d want to know: can court administrators see where a backlog may grow and which procedural steps are causing delays, without predicting a case outcome?",
    "Cases move through different procedural stages. An average closure time can hide delays and give planners a misleading sense of certainty.",
    "Administrators can plan capacity around estimated duration ranges and identify stages to review while keeping judicial decisions independent.",
    "Planning court capacity around case timelines that vary?",
  ],
  [
    "child-wellbeing-intelligence",
    "The question I’d ask is this: can a program lead see where families are waiting too long for support, without assigning a risk label to individual children?",
    "Service providers may each see part of a family’s journey. Gaps between referrals and follow-up can be hard to measure across programs.",
    "Program teams can identify service access gaps and track whether referrals reach the right support, while protecting families’ privacy.",
    "Trying to measure where support is delayed, not label the families who need it?",
  ],
  [
    "procurement-integrity-intelligence",
    "The question I start with is this: before a procurement review, can an analyst see which tenders merit a closer look and exactly what records support that view?",
    "Patterns across suppliers and awards are hard to spot across disconnected records, and some apparently unusual patterns have legitimate explanations.",
    "Analysts can select cases for review with evidence they can inspect and reproduce, without treating an indicator as a finding of misconduct.",
    "Want to prioritize integrity reviews with evidence reviewers can reproduce?",
  ],
  [
    "ai-knowledge-policy-advisor",
    "Here’s what I’d want to know: can a staff member get a usable answer to a policy question and see exactly which approved document supports it?",
    "Staff may find several policy versions or an answer without context. A fluent answer is not helpful if it relies on the wrong authority or an outdated document.",
    "Staff can find a source-backed answer, check what applies, and know when to escalate instead of guessing.",
    "Need staff to find the right policy, not just a plausible answer?",
  ],
  [
    "disaster-crisis-intelligence",
    "The question I’d ask is this: before the next incident briefing, can the duty officer tell which locations need verification and what the next hour could bring?",
    "Field reports, sensor readings, and forecasts arrive at different times and scales. Stale or conflicting information is hard to reconcile under pressure.",
    "Coordination teams can compare observed conditions with forecast ranges, prioritize verification, and assign follow-ups without mistaking a forecast for an official warning.",
    "Trying to turn early warning signals into coordinated, verified action?",
  ],
];

describe("solution stories (rollout of the remaining 15 pages)", () => {
  it("covers exactly the 15 listed routes, each an existing solution, none of them a pilot", () => {
    expect(briefStories.map((s) => s.slug)).toEqual(APPROVED.map(([slug]) => slug));
    for (const s of briefStories) {
      expect(solutions.some((x) => x.slug === s.slug), s.slug).toBe(true);
      expect(storyFor(s.slug)).toBe(s);
    }
    const pilots = solutionStories.map((s) => s.slug);
    expect(briefStories.some((s) => pilots.includes(s.slug))).toBe(false);
    // Together with the two pilots, every solution page now has a story.
    expect([...pilots, ...briefStories.map((s) => s.slug)].sort()).toEqual(solutions.map((s) => s.slug).sort());
  });

  it.each(APPROVED)("%s: uses the approved opening, cards and contact heading", (slug, opening, challenge, outcome, heading) => {
    const story = storyFor(slug)!;
    expect(story.kind).toBe("brief");
    expect(story.subtitle).toBeUndefined();
    expect(story.introduction).toBe(opening);
    expect(story.challenge).toBe(challenge);
    expect(story.outcome).toBe(outcome);
    expect(story.contact).toEqual({ heading, text: BRIEF_CONTACT_TEXT, email: "eng.mysara09@gmail.com" });
    expect(story.tabLabels).toEqual({ "implementation-blueprint": "Evidence & Measurement" });
  });

  it("shares the approved status statement and contact line", () => {
    expect(BRIEF_STATUS).toBe(
      "This page describes a proposed advisory capability. The example is illustrative; no deployment or measured outcome is claimed.",
    );
    expect(BRIEF_CONTACT_TEXT).toBe("Let’s talk about the decision you need to make and how to test a first version.");
  });

  it("gives every page a scenario, a four-step architecture flow, design principles and a proposed pilot", () => {
    for (const s of briefStories) {
      expect(s.overview.scenario.length, s.slug).toBeGreaterThan(0);
      expect(s.hood.flow, s.slug).toHaveLength(4);
      expect(s.hood.principles.length, s.slug).toBeGreaterThan(0);
      expect(s.pilot.length, s.slug).toBeGreaterThan(0);
    }
  });

  it("leaves out the build-note sentences removed before the public launch", () => {
    const text = allText(briefStories).join("\n");
    for (const removed of [
      "Show staffing and smart-gate availability separately",
      "Unlike the passenger-flow page",
      "Use a flood example to distinguish",
      "Do not promise a specific lead time",
      "The portfolio should show only the workflow and safeguards",
      "Do not use real case material in the public demo.",
    ]) {
      expect(text, removed).not.toContain(removed);
    }
    // The sentence that shared a callout with a removed one stays.
    expect(text).toContain("The public example uses fictional, non-graphic records only.");
  });

  it("keeps the content guardrails", () => {
    for (const s of briefStories) {
      const text = allText(s).join("\n");
      expect(text, s.slug).not.toMatch(/—/);
      // No implied deployment, achieved results, client metrics or links elsewhere.
      expect(text, s.slug).not.toMatch(/\b(deployed|in production|proven|guaranteed|achieved|reduced by|improved by)\b/i);
      expect(text, s.slug).not.toMatch(/\d+\s?%/);
      expect(text, s.slug).not.toMatch(/linkedin|https?:\/\//i);
    }
  });
});
