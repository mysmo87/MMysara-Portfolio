import type { StoryBase } from "./solution-stories";

/**
 * First-person stories for the remaining 15 solution pages (rollout after the
 * two pilots in solution-stories.ts, which stay as they are).
 *
 * Presentation only. Like the pilots, this file is kept apart from
 * solutions.ts, which feeds the AI Advisor, so these pages change what
 * visitors read without changing what the advisor knows or how it answers.
 *
 * Copy as approved for preview. The Business Overview walk-through is an
 * illustrative scenario, not a completed engagement; every pilot measure is
 * proposed, not achieved. No client names, partnerships, client metrics or
 * personal case data.
 */

/** Opens Evidence & Measurement on every rollout page. */
export const BRIEF_STATUS =
  "This page describes a proposed advisory capability. The example is illustrative; no deployment or measured outcome is claimed.";

export const BRIEF_CONTACT_TEXT = "Let’s talk about the decision you need to make and how to test a first version.";

const EMAIL = "eng.mysara09@gmail.com";

export interface BriefStory extends StoryBase {
  kind: "brief";
  /** Business Overview. */
  overview: {
    /** The illustrative scenario, one numbered step per entry. */
    scenario: string[];
    /** Further points shown under the scenario. */
    notes?: string[];
    /** Boundaries, shown as callouts. */
    boundaries?: string[];
  };
  /** Under the Hood. */
  hood: {
    /** Architecture flow, in order. */
    flow: string[];
    principles: string[];
    /** The decision boundary, shown as a callout. */
    boundary?: string;
  };
  /** Evidence & Measurement: the proposed pilot, one numbered card per entry. */
  pilot: string[];
}

type BriefInput = Omit<BriefStory, "kind" | "tabLabels" | "contact" | "subtitle"> & { contactHeading: string };

const brief = ({ contactHeading, ...story }: BriefInput): BriefStory => ({
  ...story,
  kind: "brief",
  tabLabels: { "implementation-blueprint": "Evidence & Measurement" },
  contact: { heading: contactHeading, text: BRIEF_CONTACT_TEXT, email: EMAIL },
});

export const briefStories: BriefStory[] = [
  brief({
    slug: "intelligent-investigation-management",
    introduction:
      "The question I start with is this: can a supervisor tell which case needs attention, what evidence supports the next step, and who owns it before the case review starts?",
    challenge:
      "Case notes, evidence records, and tasks may be tracked in different systems. Supervisors spend the review reconstructing the case instead of moving it forward.",
    outcome:
      "Investigators and supervisors can review the case narrative, open questions, and evidence together before approving the next action.",
    overview: {
      scenario: [
        "Start with the weekly case review.",
        "The supervisor sees an overdue evidence request and a gap in the narrative, opens the underlying records, assigns the follow-up, and records the decision.",
        "Before handoff, a reviewer can see what is established, what is inferred, and what is still missing.",
      ],
      notes: [
        "For supervisors, the key question is whether a case is ready to progress. For investigators, it is what to do next.",
        "A related-case lead can be routed for review without merging case or evidence records.",
      ],
    },
    hood: {
      flow: ["Authorized case and evidence references", "Linked timeline and tasks", "Source-backed review", "Supervised handoff"],
      principles: [
        "Keep original evidence in its system of record, track provenance and access, and require reviewers to resolve conflicting records.",
      ],
      boundary: "Draft summaries link to source items and never stand in for the evidence or amend chain of custody.",
    },
    pilot: [
      "Pilot on fictional or approved historical cases.",
      "Compare time to prepare a review, source accuracy, and missed handoff requirements against the manual workflow.",
      "Count unsupported statements and check that unresolved issues stay visible.",
    ],
    contactHeading: "Working to make case reviews faster without weakening evidence controls?",
  }),
  brief({
    slug: "digital-forensics-intelligence",
    introduction:
      "Here’s what I’d want to know: when digital evidence arrives from several sources, can an examiner build a defensible timeline without losing track of where each item came from?",
    challenge:
      "Forensic tools can produce separate reports with inconsistent timestamps, duplicate artifacts, and different formats. The examiner still has to reconcile them.",
    outcome: "Examiners can review a source-linked timeline, see where the records disagree, and document why a finding is supported.",
    overview: {
      scenario: [
        "An examiner receives several authorized extraction reports.",
        "Rather than merging them into one opaque file, the workflow preserves each source, surfaces timing conflicts, and lets the examiner record the interpretation and its limits before peer review.",
        "The output is a structured narrative the next examiner can reproduce, with direct references to underlying artifacts and a separate record of what remains uncertain.",
      ],
    },
    hood: {
      flow: ["Approved forensic exports", "Integrity and provenance checks", "Normalized working index", "Examiner review"],
      principles: ["Preserve source hashes, time-zone assumptions, extraction limitations, and versioned notes."],
      boundary: "Use read-only derivatives and controlled access; do not alter original evidence or infer certainty from coincident events.",
    },
    pilot: [
      "Compare time to assemble a timeline, traceability of cited artifacts, and examiner agreement on known-answer examples.",
      "Include clock offsets, duplicate records, and incomplete extracts.",
    ],
    contactHeading: "Need to connect forensic findings without breaking traceability?",
  }),
  brief({
    slug: "child-protection-exploitation-intelligence",
    introduction:
      "The question I’d ask is this: when an urgent safeguarding referral reaches a specialist team, can they see what needs action without exposing sensitive material to everyone on the case?",
    challenge:
      "Referrals and updates can arrive through different authorized channels and may be incomplete or duplicative. Wider sharing is not a safe answer.",
    outcome:
      "Specialist teams can prioritize review, coordinate safeguarding actions, and track who owns the next step with tightly restricted access.",
    overview: {
      scenario: [
        "A safeguarding lead sees a new referral alongside existing case references and flags it for human review.",
        "The team checks urgency, avoids duplicate outreach, and records the authorized referral or safeguarding decision.",
      ],
      notes: [
        "Where separately authorized, specialist examiners can use a restricted queue to review text, image, and video evidence already held under lawful authority and securely share verified findings with safeguarding staff.",
      ],
      boundaries: [
        "The public example uses fictional, non-graphic records only. The portfolio should show only the workflow and safeguards, never evidence, case details, or example images.",
      ],
    },
    hood: {
      flow: ["Authorized referral metadata", "Restricted review queue", "Safeguarding decision and referral", "Auditable follow-up"],
      principles: [
        "Limit access by role and need to know; keep sensitive material in approved systems.",
        "Separate confirmed facts from unverified reports and route overrides or conflicts to specialists.",
      ],
      boundary: "No automated determination.",
    },
    pilot: [
      "Use fictional or appropriately approved cases to test missed urgent referrals, reviewer agreement, time to specialist review, and whether access and audit controls work.",
      "Do not use real case material in the public demo.",
    ],
    contactHeading: "Designing a safer way to coordinate sensitive safeguarding referrals?",
  }),
  brief({
    slug: "cyber-financial-crime-intelligence",
    introduction:
      "The question I start with is this: when a cyber incident and suspicious transactions appear in separate queues, can authorized analysts tell whether the evidence supports investigating them together?",
    challenge:
      "Incident tickets, payment records, and fraud alerts can tell different pieces of the story without showing which connections are reliable.",
    outcome:
      "Defensive teams can assemble a source-linked view of suspected loss, prioritize review, and hand off findings with evidence and uncertainty intact.",
    overview: {
      scenario: [
        "Start with a suspected account compromise and a disputed transaction.",
        "Analysts compare time windows and approved references, distinguish sender and beneficiary accounts, separate exact matches from uncertain ones, and document whether to coordinate a response or keep the cases separate.",
      ],
    },
    hood: {
      flow: [
        "Authorized incident and transaction records",
        "Normalized time and reference fields",
        "Candidate links with confidence and evidence",
        "Analyst disposition",
      ],
      principles: ["Use read-only feeds and role-based access."],
      boundary: "Keep analytics defensive; no intrusion, automated accusations, or unauthorized account actions.",
    },
    pilot: [
      "Test on approved historical cases or synthetic incident-and-payment records.",
      "Measure validated link precision, time to review, and false escalations; distinguish confirmed loss from suspected exposure.",
    ],
    contactHeading: "Trying to connect defensive cyber investigations and financial casework?",
  }),
  brief({
    slug: "narcotics-chemical-profiling",
    introduction:
      "Here’s what I’d want to know: when two lab profiles look similar, can a forensic chemist see whether that resemblance survives quality checks and expert review?",
    challenge:
      "Reference sets, instrument variation, and sample quality can affect similarity. A visual match alone does not prove a common origin.",
    outcome:
      "Chemists can prioritize profiles for comparison and explain why a similarity is worth further examination without overstating it.",
    overview: {
      scenario: [
        "Start with two already-authorized forensic lab records.",
        "The chemist checks quality, reviews a candidate comparison against controlled references, and documents limitations before any further investigative use.",
      ],
      notes: [
        "A second view could show validated component findings and aggregate shifts in profiles, with clear boundaries between lab observations and investigative hypotheses.",
      ],
    },
    hood: {
      flow: ["Authorized GC–MS records", "Quality and comparability checks", "Candidate similarity review", "Documented chemist interpretation"],
      principles: ["Preserve lab records, custody references, instrument metadata, and method versions."],
      boundary: "Distinguish screening similarity from any formally supported conclusion about identity or origin.",
    },
    pilot: [
      "Use blinded, lab-approved comparisons with known controls.",
      "Track repeatability, false associations, and agreement across reviewers or instruments.",
      "Do not claim a match, common source, or operational outcome without validation.",
    ],
    contactHeading: "Need to evaluate forensic similarity with defensible lab controls?",
  }),
  brief({
    slug: "ghost-company-detection",
    introduction:
      "The question I’d ask is this: which registered businesses warrant a closer look, and what evidence would distinguish ordinary administrative gaps from a real inconsistency?",
    challenge:
      "Registries and licensing records may be incomplete or out of date. Shared addresses and gaps in filings can have legitimate explanations.",
    outcome:
      "Reviewers can prioritize entity verification using explainable discrepancies without treating a flag as proof of wrongdoing.",
    overview: {
      scenario: [
        "A reviewer opens a flagged company, checks when the underlying records were updated, reviews plausible explanations, and decides whether to request verification, defer, or close the lead.",
        "Outcomes feed back into quality review.",
      ],
      notes: ["The focus is possible misuse of employment or permit systems."],
      boundaries: ["Licensing, labor, and permit records are considered together only when the relevant teams are authorized to link them."],
    },
    hood: {
      flow: ["Authorized business records", "Entity reconciliation with confidence", "Explainable inconsistency checks", "Human verification"],
      principles: ["Preserve source dates, flag ambiguous matches, and apply corroboration requirements."],
      boundary: "Do not flag solely on a shared address or missing field, and do not automatically sanction or deny service.",
    },
    pilot: [
      "Benchmark flagged and unflagged samples with approved reviewers.",
      "Measure review yield, false referrals, unresolved records, and time to verified disposition.",
    ],
    contactHeading: "Looking to improve company verification without creating avoidable referrals?",
  }),
  brief({
    slug: "intelligent-passenger-pre-clearance",
    introduction:
      "The question I start with is this: before a traveler arrives, can authorized staff separate cases that are ready for routine processing from those that need a document check?",
    challenge:
      "Incomplete or conflicting records often become visible at the point of arrival, where staff have less time to resolve them.",
    outcome: "Authorized staff can see what needs verification earlier and route exceptions for timely human review.",
    overview: {
      scenario: [
        "Picture a document mismatch detected ahead of arrival.",
        "The reviewer sees the source and age of the mismatch, checks the permitted records, and records whether it was resolved or needs a manual review at arrival.",
      ],
    },
    hood: {
      flow: ["Approved travel and document data", "Completeness and consistency checks", "Explainable exception queue", "Authorized decision"],
      principles: [
        "Use minimum necessary data, retain review and correction history, and fall back to manual processing if a feed is delayed.",
      ],
      boundary: "No automatic adverse immigration decision or demographic profiling.",
    },
    pilot: [
      "In an approved shadow pilot, measure avoidable referrals, time to resolve exceptions, manual-review workload, and routine processing time.",
      "Check errors across relevant operational segments before recommending rollout.",
    ],
    contactHeading: "Working to resolve document exceptions before they reach the arrivals queue?",
  }),
  brief({
    slug: "passenger-flow-resource-optimization",
    introduction:
      "Here’s what I’d want to know: if arrivals bunch up in the next hour, can a duty manager see where a queue will build and which staffing option is feasible?",
    challenge:
      "Flight plans show expected arrivals, but passenger waves, staffing constraints, and processing times can change faster than a static roster.",
    outcome:
      "Teams can anticipate queues, compare feasible staffing or gate options, and understand the likely effect before acting.",
    overview: {
      scenario: [
        "A cluster of delayed flights converges.",
        "The manager compares opening one lane with reallocating staff from another zone, checks minimum coverage and accessibility, and sees what changes if arrivals move again.",
      ],
      notes: [
        "Show staffing and smart-gate availability separately so the manager can compare an extra staffed counter with a change to gate capacity.",
      ],
    },
    hood: {
      flow: [
        "Aggregate schedules, counts, and queue data",
        "Hourly demand forecasts with uncertainty",
        "Capacity and roster scenarios",
        "Manager decision",
      ],
      principles: [
        "Distinguish predicted demand from feasible staffing under certification, shift, accessibility, and service constraints.",
      ],
      boundary: "Use aggregated flows rather than person-level risk data.",
    },
    pilot: [
      "Backtest forecast error by lead time and compare proposed scenarios with the existing plan on wait times, staffing hours, and service across zones.",
      "Run a supervised shadow trial before claiming benefits.",
    ],
    contactHeading: "Trying to decide where to add capacity before the queue forms?",
  }),
  brief({
    slug: "open-source-intelligence-immigration",
    introduction:
      "The question I’d ask is this: can an authorized reviewer verify a specific claim against credible public records without treating an online match as proof of identity or intent?",
    challenge: "Public material is often stale, ambiguous, or out of context. A weak match can create an unfair or costly referral.",
    outcome: "Reviewers can verify narrowly defined claims using attributable sources, record uncertainty, and close unsupported leads.",
    overview: {
      scenario: [
        "Start with an application claim about an organization.",
        "Review approved public business or institutional sources, compare the date and registration details, and document whether they corroborate the claim, contradict it, or leave it unresolved.",
      ],
    },
    hood: {
      flow: [
        "Approved public-source references",
        "Dated source and provenance checks",
        "Claim-level corroboration",
        "Authorized review and correction",
      ],
      principles: [
        "Restrict collection to the approved purpose.",
        "Do not use private profiles, protected attributes, broad social-media surveillance, or behavior-based traveler scoring.",
      ],
      boundary: "No automated adverse decisions.",
    },
    pilot: [
      "Use approved test cases with known ambiguities.",
      "Measure corroboration accuracy, false matches, provenance completeness, and whether unverified findings are excluded from decisions.",
    ],
    contactHeading: "Need a defensible way to verify public-source claims without turning them into risk scores?",
  }),
  brief({
    slug: "airport-digital-twin",
    introduction:
      "The question I start with is this: before changing an arrivals configuration, can airport teams see whether it removes a bottleneck or just moves it downstream?",
    challenge:
      "A local change can improve one queue while crowding another. Live dashboards show the current state but do not answer what might happen under a different plan.",
    outcome: "Operators can compare configurations in a calibrated model before deciding whether to trial one in the terminal.",
    overview: {
      scenario: [
        "Start with a gate outage in the morning peak.",
        "The operations team compares rerouting passengers, opening a temporary processing point, and staggering releases, then sees the effects on queues, walking time, and downstream capacity.",
      ],
    },
    hood: {
      flow: [
        "Airport layout, aggregate flows, and resource constraints",
        "Calibrated simulation",
        "Comparable scenarios",
        "Supervised operational trial",
      ],
      principles: [
        "Show assumptions and separate observed from simulated figures.",
        "Unlike the passenger-flow page, focus on system-wide layout and disruption scenarios rather than near-term rosters.",
      ],
    },
    pilot: [
      "Calibrate against one period and validate against another, including a known disruption if approved data exist.",
      "Compare queue locations, throughput, and travel times.",
      "Treat estimated gains as modeled, not observed.",
    ],
    contactHeading: "Want to test a terminal change before trying it live?",
  }),
  brief({
    slug: "judicial-case-duration-prediction",
    introduction:
      "Here’s what I’d want to know: can court administrators see where a backlog may grow and which procedural steps are causing delays, without predicting a case outcome?",
    challenge:
      "Cases move through different procedural stages. An average closure time can hide delays and give planners a misleading sense of certainty.",
    outcome:
      "Administrators can plan capacity around estimated duration ranges and identify stages to review while keeping judicial decisions independent.",
    overview: {
      scenario: [
        "At a monthly operations review, staff see a widening range for a defined case cohort.",
        "They check whether delay is concentrated in scheduling or document completion, then decide where administrative capacity might help.",
      ],
    },
    hood: {
      flow: [
        "Authorized case events and procedural milestones",
        "Stage and duration estimates with uncertainty",
        "Backlog scenarios",
        "Administrative planning",
      ],
      principles: [
        "Handle open cases without treating them as completed, avoid later-stage leakage, and monitor drift and errors by case category.",
      ],
      boundary: "Do not predict merits, rulings, or individual judicial performance.",
    },
    pilot: [
      "Test chronologically against a simple historical baseline.",
      "Report range coverage, error, and usefulness for capacity planning; confirm estimates are not used to prioritize merits or determine outcomes.",
    ],
    contactHeading: "Planning court capacity around case timelines that vary?",
  }),
  brief({
    slug: "child-wellbeing-intelligence",
    introduction:
      "The question I’d ask is this: can a program lead see where families are waiting too long for support, without assigning a risk label to individual children?",
    challenge:
      "Service providers may each see part of a family’s journey. Gaps between referrals and follow-up can be hard to measure across programs.",
    outcome:
      "Program teams can identify service access gaps and track whether referrals reach the right support, while protecting families’ privacy.",
    overview: {
      scenario: [
        "A program lead sees a rise in overdue follow-ups in a service area, checks denominators and coverage, and assigns a service owner to investigate capacity or process gaps.",
      ],
      notes: [
        "Qualified practitioners may review relevant health, developmental, or social indicators within their authorized care workflow to decide whether a family should be offered support sooner.",
      ],
      boundaries: [
        "Authorized practitioners retain responsibility for individual support. The analytics do not make a diagnosis, issue a risk label, or decide eligibility.",
      ],
    },
    hood: {
      flow: [
        "Approved service data",
        "Privacy-preserving linkage or aggregation",
        "Access and follow-up indicators",
        "Service planning and accountable follow-up",
      ],
      principles: ["Suppress small groups and limit identifiable data to authorized care workflows."],
      boundary: "Separate missing records from no service; avoid individual risk scores and automated eligibility decisions.",
    },
    pilot: [
      "Pilot against approved aggregate snapshots.",
      "Check matching and denominator quality, measure time to first support and follow-up completion, and examine disparities without exposing families.",
    ],
    contactHeading: "Trying to measure where support is delayed, not label the families who need it?",
  }),
  brief({
    slug: "procurement-integrity-intelligence",
    introduction:
      "The question I start with is this: before a procurement review, can an analyst see which tenders merit a closer look and exactly what records support that view?",
    challenge:
      "Patterns across suppliers and awards are hard to spot across disconnected records, and some apparently unusual patterns have legitimate explanations.",
    outcome:
      "Analysts can select cases for review with evidence they can inspect and reproduce, without treating an indicator as a finding of misconduct.",
    overview: {
      scenario: [
        "A reviewer sees repeated low participation in one category.",
        "They compare comparable tenders, check framework and market context, and record whether to close the flag or route it for an authorized review.",
      ],
      notes: [
        "A second review path can focus on a potential conflict of interest, using only lawfully available, documented relationships and requiring independent corroboration.",
      ],
    },
    hood: {
      flow: [
        "Authorized tender, award, and supplier records",
        "Reconciliation and peer groups",
        "Documented indicators",
        "Reviewer disposition",
      ],
      principles: ["Show coverage and entity-match confidence; avoid assumptions from a single indicator."],
      boundary: "Keep review and independent decision-making separate.",
    },
    pilot: [
      "Backtest on approved review files and a comparison sample.",
      "Measure useful referrals, false alerts, time to assemble evidence, and whether similarly situated tenders are treated consistently.",
    ],
    contactHeading: "Want to prioritize integrity reviews with evidence reviewers can reproduce?",
  }),
  brief({
    slug: "ai-knowledge-policy-advisor",
    introduction:
      "Here’s what I’d want to know: can a staff member get a usable answer to a policy question and see exactly which approved document supports it?",
    challenge:
      "Staff may find several policy versions or an answer without context. A fluent answer is not helpful if it relies on the wrong authority or an outdated document.",
    outcome: "Staff can find a source-backed answer, check what applies, and know when to escalate instead of guessing.",
    overview: {
      scenario: [
        "A new employee asks which approval is required for an internal request.",
        "The advisor shows the applicable source and version, calls out conflicting guidance if present, and directs the user to the policy owner if the evidence is insufficient.",
      ],
    },
    hood: {
      flow: ["Approved, versioned policy documents", "Permission-aware retrieval", "Cited answer or abstention", "Feedback and escalation"],
      principles: [
        "Apply access control at retrieval, handle effective dates and superseded versions, and treat source text as reference material rather than instructions.",
      ],
      boundary: "No unauthorized actions or policy overrides.",
    },
    pilot: [
      "Test on a policy-owner-reviewed question set, including conflicts, outdated documents, restricted content, and unanswerable questions.",
      "Measure citation accuracy, answer correctness, abstention quality, and access leakage.",
    ],
    contactHeading: "Need staff to find the right policy, not just a plausible answer?",
  }),
  brief({
    slug: "disaster-crisis-intelligence",
    introduction:
      "The question I’d ask is this: before the next incident briefing, can the duty officer tell which locations need verification and what the next hour could bring?",
    challenge:
      "Field reports, sensor readings, and forecasts arrive at different times and scales. Stale or conflicting information is hard to reconcile under pressure.",
    outcome:
      "Coordination teams can compare observed conditions with forecast ranges, prioritize verification, and assign follow-ups without mistaking a forecast for an official warning.",
    overview: {
      scenario: [
        "During a heavy-rain event, the officer sees observed impacts separately from forecast hotspots.",
        "A conflicting sensor reading becomes a verification task with an owner and a time, while authorized leaders decide whether to pre-position resources or issue a communication.",
      ],
      notes: [
        "Use a flood example to distinguish current impacts, a near-term outlook, and longer-horizon scenario planning for infrastructure and response capacity.",
      ],
      boundaries: ["Do not promise a specific lead time before local validation."],
    },
    hood: {
      flow: [
        "Authorized weather, sensors, terrain, and incident reports",
        "Quality and freshness checks",
        "Observed map and uncertainty-aware outlook",
        "Verified tasks and decisions",
      ],
      principles: ["Label timestamps, unavailable feeds, and forecast uncertainty."],
      boundary: "Keep official warnings and response decisions with the authorized authority.",
    },
    pilot: [
      "Replay approved events and run tabletop exercises.",
      "Measure lead time at useful thresholds, missed and false alerts, and time from first signal to verified task.",
      "Do not present modeled effects as observed response improvements.",
    ],
    contactHeading: "Trying to turn early warning signals into coordinated, verified action?",
  }),
];
