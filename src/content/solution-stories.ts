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
 * Pilot: Driver Risk Intelligence only. Same rules as solutions.ts: no client
 * names, no implied deployment, and no results presented as achieved.
 */

export interface StoryPoint {
  title: string;
  text: string;
}

export interface SolutionStory {
  slug: string;
  /** First-person introduction shown under the title. */
  introduction: string;
  challenge: string;
  outcome: string;
  /** Page-specific tab labels; tab ids (and deep links) stay the same. */
  tabLabels?: { "implementation-blueprint"?: string };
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
  contact: { heading: string; text: string; email: string };
}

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
];

export const storyFor = (slug: string) => solutionStories.find((s) => s.slug === slug);
