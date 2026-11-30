import type { MethodologyStage } from "./types";

/**
 * Execution Strategy: initial draft stages.
 * The detailed methodology will be refined and approved in a later iteration.
 * Every field below is editable.
 */
export const methodologyStatus = "draft" as const;

export const methodology: MethodologyStage[] = [
  {
    number: "01",
    title: "Understand the Mission",
    summary:
      "Start from the organization's mandate, priorities and operational realities, not from technology.",
    focus: [
      "Mandate, strategic priorities and measures of success",
      "Operational challenges seen from the frontline",
      "Legal, ethical and policy boundaries",
    ],
    outputs: ["Shared mission and outcome statement", "Stakeholder map"],
  },
  {
    number: "02",
    title: "Assess Current Capabilities",
    summary:
      "Build an honest picture of today's data, systems, skills, processes and governance.",
    focus: [
      "Data landscape, quality and accessibility",
      "Existing systems and analytical tools",
      "Skills, processes and governance maturity",
    ],
    outputs: ["Capability baseline", "Key gaps and dependencies"],
  },
  {
    number: "03",
    title: "Identify and Prioritize Opportunities",
    summary:
      "Find where intelligence and AI can create the most operational value, and prioritize by impact, feasibility and risk.",
    focus: [
      "Opportunities linked to mission outcomes",
      "Feasibility given data and capability",
      "Risk, ethics and readiness for adoption",
    ],
    outputs: ["Prioritized opportunity portfolio", "Initial value hypotheses"],
  },
  {
    number: "04",
    title: "Design the Target Architecture",
    summary:
      "Define a vendor-independent architecture for data, analytics, AI, security and integration.",
    focus: [
      "Data and integration architecture",
      "AI, security and governance controls",
      "Technology selection criteria",
    ],
    outputs: ["Target architecture", "Technology evaluation framework"],
  },
  {
    number: "05",
    title: "Mobilize the Delivery Ecosystem",
    summary:
      "Bring together the right internal teams, technology providers and specialist capabilities for each initiative.",
    focus: [
      "Delivery model and roles",
      "Selection of specialist capabilities",
      "Governance and decision rights",
    ],
    outputs: ["Delivery model", "Governance structure"],
  },
  {
    number: "06",
    title: "Implement and Operationalize",
    summary:
      "Deliver iteratively and embed each capability into real workflows with training, change management and support.",
    focus: [
      "Iterative delivery with user feedback",
      "Integration into operational workflows",
      "Training and change management",
    ],
    outputs: ["Operational capability", "Adoption and support plan"],
  },
  {
    number: "07",
    title: "Measure and Continuously Improve",
    summary:
      "Track outcomes, model performance and adoption, and refine the capability as needs evolve.",
    focus: [
      "Outcome and adoption measures",
      "Model monitoring and review",
      "Continuous improvement cycles",
    ],
    outputs: ["Outcome measures", "Improvement roadmap"],
  },
];
