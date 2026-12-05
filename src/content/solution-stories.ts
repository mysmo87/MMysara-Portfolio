/**
 * First-person solution stories (pilot).
 *
 * A story replaces the default layout of one solution page: an introduction
 * and two summary cards above the tabs, story-led content in the first three
 * tabs, and a closing call to action. Pages without a story are unchanged.
 *
 * Kept apart from solutions.ts on purpose: the AI Advisor builds its knowledge
 * from solutions.ts, so a story changes what visitors read on the page without
 * changing what the advisor knows or how it answers.
 *
 * Pilots: Driver Risk Intelligence (fixed layout) and Police Operational
 * Readiness (composable sections). Same rules as solutions.ts: no client
 * names, no personnel data, no implied deployment, and no results presented
 * as achieved.
 *
 * The remaining 15 pages use the brief layout in solution-stories-rollout.ts.
 */

import { briefStories, type BriefStory } from "./solution-stories-rollout";

export interface StoryPoint {
  title: string;
  text: string;
}

export interface StoryBase {
  slug: string;
  /** Short line shown directly under the title. */
  subtitle?: string;
  /** First-person introduction shown under the title. */
  introduction: string;
  challenge: string;
  outcome: string;
  /** Page-specific tab labels; tab ids (and deep links) stay the same. */
  tabLabels?: { "implementation-blueprint"?: string };
  contact: { heading: string; text: string; email: string };
}

/* Composable sections ---------------------------------------------------------
 * Each content tab is a list of sections. A block is a titled group of content
 * pieces; a row places blocks side by side on wide screens. */

export type StoryTone = "ready" | "partial" | "gap";

export type StoryContent =
  | { type: "text"; text: string; emphasis?: boolean }
  | { type: "list"; items: string[] }
  | { type: "flow"; steps: StoryPoint[] }
  | { type: "stages"; items: (StoryPoint & { points?: string[] })[]; variant?: "cards" | "list" }
  | { type: "compare"; items: (StoryPoint & { label?: string; points?: string[]; footer?: StoryPoint })[] }
  | { type: "states"; items: { label: string; text: string; tone: StoryTone }[] }
  | { type: "callout"; text: string }
  | { type: "example"; label: string; text: string }
  | { type: "note"; text: string }
  | { type: "measures"; items: StoryPoint[] }
  | { type: "pair"; items: StoryContent[] };

export interface StoryBlock {
  type: "block";
  title: string;
  /** Columns spanned inside a row. */
  span?: 2;
  content: StoryContent[];
}

export type StorySection = { type: "lead"; text: string } | StoryBlock | { type: "row"; layout: "halves" | "thirds" | "narrow-wide"; blocks: StoryBlock[] };

export interface SectionStory extends StoryBase {
  kind: "sections";
  tabs: Record<"business-overview" | "under-the-hood" | "implementation-blueprint", StorySection[]>;
}

/** The first pilot's fixed layout (Driver Risk Intelligence). */
export interface ClassicStory extends StoryBase {
  kind?: undefined;
  businessOverview: {
    lead: string;
    audiences: { title: string; question: string; intro?: string; points: StoryPoint[] }[];
  };
  underTheHood: {
    flow: StoryPoint[];
    enrichment: string[];
    models: { title: string; question: string; output: string }[];
    action: { steps: StoryPoint[]; example: string; guardrail: string };
  };
  evidence: {
    prototype: string;
    caveat: string;
    measuresNote: string;
    measures: StoryPoint[];
  };
}

export type SolutionStory = ClassicStory | SectionStory | BriefStory;

export const solutionStories: SolutionStory[] = [
  {
    slug: "driver-risk-intelligence",
    introduction:
      "I didn’t want to build another score that tells us who has the most violations. I wanted to help drivers understand what to change, and help traffic teams decide where and when to intervene.",
    challenge:
      "Traffic records tell us what happened, but not which driving habits need attention or where traffic teams should act next.",
    outcome:
      "Drivers understand what to change and what they could save. Traffic teams see where and when risks are rising and can assign a timely response.",
    tabLabels: { "implementation-blueprint": "Evidence & Measurement" },
    businessOverview: {
      lead:
        "A ranking of violations is useful for enforcement, but it does not tell a driver what to do differently, and it does not tell a traffic team where to act next. So I designed this capability around two audiences, each with its own question.",
      audiences: [
        {
          title: "For drivers",
          question: "What should I change, and what difference would it make?",
          points: [
            {
              title: "See what drives the score",
              text: "Instead of a single number, drivers see the contributing factors behind it: the type and severity of their violations, how often they repeat, and when and where they tend to happen.",
            },
            {
              title: "Focus on habits they can change",
              text: "I separate the habits a driver can act on, such as a recurring violation on a regular route or at a certain time of day, from history they cannot change, so the guidance stays practical.",
            },
            {
              title: "Track the score over time",
              text: "Drivers can follow their score over time and see whether a change in habit is moving it in the right direction.",
            },
            {
              title: "Try a what-if simulator",
              text: "Drivers can test a change, such as avoiding a recurring violation, and see an estimate of the fines they could save. The estimate is illustrative, not a measure of crash risk.",
            },
          ],
        },
        {
          title: "For traffic teams",
          question: "Where and when should we intervene?",
          intro: "Patterns aggregated by time and location show where effort is most likely to make a difference.",
          points: [
            {
              title: "Awareness campaigns",
              text: "Aim campaigns at the behaviors, places and times where risk is rising, instead of broad messages for everyone.",
            },
            {
              title: "Road reviews",
              text: "Flag locations where crashes or the same violations keep clustering, so engineers can check whether road design, signage or signal timing plays a part.",
            },
            {
              title: "Patrol coverage",
              text: "Show where and when incidents are expected to rise, so shift leads can review patrol coverage ahead of time.",
            },
          ],
        },
      ],
    },
    underTheHood: {
      flow: [
        {
          title: "Authorized data",
          text: "Licensing history, crashes and violations, with their severity, timing and location. Only sources authorized for this purpose.",
        },
        {
          title: "Quality and enrichment",
          text: "Records are checked, matched and cleaned, then enriched with signals that describe behavior over time.",
        },
        {
          title: "Prediction and forecasting",
          text: "Two different models answer two different questions: one about an individual driver, one about places and times.",
        },
        {
          title: "Action workflow",
          text: "Signals become review tasks for named owners. Nothing is decided automatically.",
        },
      ],
      enrichment: [
        "Repeat violations, and how recently they occurred",
        "Recent changes in how often violations occur",
        "Severity, time of day and location patterns",
        "Age, only where lawful and justified, with accuracy and fairness checks",
      ],
      models: [
        {
          title: "Individual prediction",
          question: "How likely is this driver to have a crash or a specified violation within a defined period?",
          output: "A likelihood, with the contributing factors that explain it.",
        },
        {
          title: "Forecasting",
          question: "How many incidents or violations should we expect at this location and time?",
          output: "Expected volumes by location and time, with a range of uncertainty.",
        },
      ],
      action: {
        steps: [
          { title: "Signal", text: "A prediction or forecast crosses a threshold agreed in advance with the team." },
          { title: "Review task", text: "A task goes to a named owner, with the reason it was raised and its priority." },
          { title: "Decision and follow-up", text: "The owner decides what to do, and the decision and any follow-up are recorded." },
        ],
        example:
          "A forecast shows incidents rising at an intersection. The shift lead receives a review task and decides whether patrol coverage there should change.",
        guardrail:
          "No automatic penalties or enforcement decisions. Every signal leads to a human review, and people make every decision.",
      },
    },
    evidence: {
      prototype:
        "I prototyped a driver-facing experience that explains violation patterns and simulates the fines a driver could save by changing specific habits.",
      caveat:
        "The savings are illustrative. They show fines that could be avoided, not evidence of a reduction in crash risk.",
      measuresNote: "Proposed measures for a pilot. These are not reported results.",
      measures: [
        {
          title: "Prediction calibration",
          text: "Do predicted likelihoods match what actually happens over the defined period?",
        },
        {
          title: "Alert-review time",
          text: "How long does it take a named owner to review a signal once it crosses the threshold?",
        },
        {
          title: "Usefulness for coverage decisions",
          text: "Do shift leads find the forecasts useful when they review patrol coverage?",
        },
        {
          title: "Repeat violations versus a baseline",
          text: "Do drivers who use the experience repeat violations less often than a suitable baseline, such as a comparable group?",
        },
      ],
    },
    contact: {
      heading: "Working on a similar road safety challenge?",
      text: "Let’s talk about what you’re trying to prevent and where to start.",
      email: "eng.mysara09@gmail.com",
    },
  },
  {
    slug: "police-operational-readiness",
    kind: "sections",
    subtitle: "From hire to retire",
    introduction:
      "The question I started with was simple: if a police chief or division head has five minutes before a briefing, can they see which unit needs attention and why? And if a critical role is suddenly uncovered, can they tell who’s ready to step in and what it would take to prepare the next person?",
    challenge:
      "Hiring, qualifications, training, and staffing records can tell you a lot about individual officers without telling you whether a unit is ready today or who can cover a critical role tomorrow.",
    outcome:
      "Commanders can see where readiness is slipping, who is qualified to step in, and what training or experience would close the gaps. Officers get a clearer development path from hire to retire.",
    tabLabels: { "implementation-blueprint": "Evidence & Measurement" },
    tabs: {
      "business-overview": [
        {
          type: "lead",
          text: "I start with the five-minute briefing. Before a commander walks into the room, it should show how ready the command is, which units need attention and why, and which actions still need an owner.",
        },
        {
          type: "block",
          title: "The five-minute briefing",
          content: [
            {
              type: "flow",
              steps: [
                { title: "Overall readiness", text: "One view across the command, so the commander knows at a glance where things stand today." },
                { title: "Units that need attention", text: "Units where readiness is slipping are highlighted, instead of hidden in a long table." },
                { title: "Why each unit was flagged", text: "The commander drills into the reason, such as an expired qualification, a training gap or an uncovered critical role." },
                { title: "Actions that need an owner", text: "Each issue ends with the action it needs and who should own it." },
              ],
            },
          ],
        },
        {
          type: "block",
          title: "From hire to retire",
          content: [
            {
              type: "text",
              emphasis: true,
              text: "Behind the briefing, workforce analytics supports readiness and sustained performance across a whole career.",
            },
            {
              type: "stages",
              items: [
                {
                  title: "Hire and place",
                  text: "Help authorized teams assess relevant qualifications and skills against clear role requirements, so officers can start where they are best equipped to succeed.",
                },
                {
                  title: "Develop and sustain readiness",
                  text: "Identify training, recertification, mentoring, or supervised experience that can close specific gaps. Track progress over time and support high performance without reducing an officer to a single score.",
                },
                {
                  title: "Plan coverage and succession",
                  text: "Show who can step in now, who needs preparation, and where no qualified backup exists.",
                },
              ],
            },
          ],
        },
        {
          type: "row",
          layout: "halves",
          blocks: [
            {
              type: "block",
              title: "Coverage and succession are different questions",
              content: [
                {
                  type: "compare",
                  items: [
                    {
                      label: "Temporary",
                      title: "Coverage",
                      text: "Annual leave, extended unpaid leave, or injury. Who covers the role until the officer returns?",
                    },
                    {
                      label: "Permanent",
                      title: "Succession",
                      text: "Retirement or an unexpected vacancy. Who takes on the role, and how ready are they? For planned retirement, I support a handover and knowledge transfer that respect the officer’s plans.",
                    },
                  ],
                },
              ],
            },
            {
              type: "block",
              title: "For every critical role",
              content: [
                {
                  type: "states",
                  items: [
                    { label: "Ready now", text: "A qualified officer can step in today.", tone: "ready" },
                    { label: "Needs preparation", text: "A candidate is close, with specific gaps to close first.", tone: "partial" },
                    { label: "No qualified backup", text: "Nobody qualifies yet. The gap is flagged, not hidden.", tone: "gap" },
                  ],
                },
              ],
            },
          ],
        },
      ],
      "under-the-hood": [
        {
          type: "block",
          title: "Architecture flow",
          content: [
            {
              type: "flow",
              steps: [
                { title: "Authorized workforce data", text: "Role and assignment history, qualifications, training, recent assessments and availability, with freshness and gaps shown." },
                { title: "Role requirements", text: "Each role separates mandatory requirements from preferred experience." },
                { title: "Readiness and coverage analysis", text: "Verified requirements show who is Ready Now. Forecasting anticipates gaps where the evidence supports it." },
                { title: "Action and reassessment", text: "Each gap becomes an action with an owner and a target date, then readiness is reassessed." },
              ],
            },
          ],
        },
        {
          type: "row",
          layout: "thirds",
          blocks: [
            {
              type: "block",
              title: "Authorized data",
              content: [
                {
                  type: "list",
                  items: [
                    "Role and assignment history",
                    "Qualifications and certifications",
                    "Training records and recent assessments",
                    "Availability, or fitness-for-duty status where permitted",
                    "Data freshness and missing evidence, shown for every record",
                  ],
                },
                {
                  type: "callout",
                  text: "Sensitive medical information is never exposed. Coverage planning uses only the availability or fitness-for-duty status it needs, where permitted.",
                },
              ],
            },
            {
              type: "block",
              title: "Requirements",
              span: 2,
              content: [
                {
                  type: "compare",
                  items: [
                    {
                      title: "Mandatory requirements",
                      text: "Must be met and verified. No aggregate score can compensate for a missing mandatory requirement.",
                    },
                    {
                      title: "Preferred experience",
                      text: "Strengthens the fit for a role, but never replaces a mandatory requirement.",
                    },
                  ],
                },
                {
                  type: "states",
                  items: [
                    { label: "Verified", text: "Evidence confirms the requirement is met.", tone: "ready" },
                    { label: "Not yet verified", text: "Evidence is missing or out of date. It needs checking, not a conclusion.", tone: "partial" },
                    { label: "Not qualified", text: "Evidence shows the requirement is not met.", tone: "gap" },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "block",
          title: "Ready now, and ready next",
          content: [
            {
              type: "compare",
              items: [
                {
                  title: "Ready Now",
                  text: "Who meets every verified requirement for this role today?",
                  footer: { title: "Based on", text: "Verified requirements only." },
                },
                {
                  title: "Forecasting",
                  text: "Which known dates will open a coverage gap, and when could a candidate become ready?",
                  footer: { title: "Based on", text: "Evidence that supports a forecast. Where it does not, no forecast is shown." },
                },
              ],
            },
            {
              type: "pair",
              items: [
                {
                  type: "example",
                  label: "Every suggested replacement explains",
                  text: "Role fit, remaining gaps, and relevant timing.",
                },
                { type: "callout", text: "If nobody qualifies, the system says so explicitly." },
              ],
            },
          ],
        },
        {
          type: "block",
          title: "Action workflow",
          content: [
            {
              type: "flow",
              steps: [
                { title: "Assign an owner", text: "Every gap gets a named owner." },
                { title: "Set a target date", text: "Each action has a date to work toward." },
                { title: "Reassess after completion", text: "Readiness is reassessed once the action is complete." },
              ],
            },
            {
              type: "pair",
              items: [
                { type: "example", label: "Example actions", text: "Recertification, a role-specific exercise, or a supervised assignment." },
                {
                  type: "callout",
                  text: "Authorized leaders make all hiring, assignment, and promotion decisions. The system supports review, not automatic selection.",
                },
              ],
            },
          ],
        },
      ],
      "implementation-blueprint": [
        {
          type: "row",
          layout: "narrow-wide",
          blocks: [
            {
              type: "block",
              title: "What I prototyped",
              content: [
                {
                  type: "text",
                  emphasis: true,
                  text: "A command briefing using fictional data, designed to move from overall readiness to the units that need attention and show why they were flagged.",
                },
                { type: "callout", text: "Fictional data only. No client and no actual personnel data." },
              ],
            },
            {
              type: "block",
              title: "What I’d validate next",
              content: [
                {
                  type: "stages",
                  variant: "list",
                  items: [
                    { title: "Role-based replacement recommendations", text: "Suggested replacements for a role, with fit, gaps and timing explained." },
                    { title: "Temporary coverage planning", text: "Cover for leave and injury, planned ahead of known dates." },
                    { title: "Development plans", text: "Actions that close specific gaps before they are needed." },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "block",
          title: "Proposed pilot measures",
          content: [
            { type: "note", text: "Proposed measures for a pilot. These are not reported results." },
            {
              type: "measures",
              items: [
                { title: "Verified backup coverage", text: "Percentage of critical roles with a verified qualified backup." },
                { title: "Time to identify coverage", text: "Time needed to identify coverage when a critical role is uncovered." },
                { title: "Gaps closed in time", text: "Percentage of development actions that close a gap before the required handover or coverage date." },
              ],
            },
          ],
        },
      ],
    },
    contact: {
      heading: "Planning for a critical role that can’t go uncovered?",
      text: "Let’s talk about how to assess readiness and build a qualified backup.",
      email: "eng.mysara09@gmail.com",
    },
  },
];

export const storyFor = (slug: string): SolutionStory | undefined =>
  solutionStories.find((s) => s.slug === slug) ?? briefStories.find((s) => s.slug === slug);
