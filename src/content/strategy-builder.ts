/**
 * Build Your AI Strategy: Version 1 structure only.
 * The workflow, scoring and roadmap logic will be defined separately.
 * No recommendations, budgets or delivery commitments are generated.
 */
export interface StrategyStep {
  id: string;
  number: string;
  title: string;
  prompt: string;
  mode: "single" | "multiple";
  maxSelections?: number;
  options: { value: string; label: string; hint?: string }[];
}

export const strategySteps: StrategyStep[] = [
  {
    id: "organization",
    number: "01",
    title: "Organization type",
    prompt: "Which best describes your organization?",
    mode: "single",
    options: [
      { value: "police", label: "Police or law enforcement agency" },
      { value: "border", label: "Border, immigration or customs authority" },
      { value: "justice", label: "Justice or judicial body" },
      { value: "social", label: "Social protection or child services" },
      { value: "emergency", label: "Emergency or crisis management authority" },
      { value: "integrity", label: "Audit, integrity or anti-corruption body" },
      { value: "government", label: "Ministry or central government" },
      { value: "other", label: "Other" },
    ],
  },
  {
    id: "domains",
    number: "02",
    title: "Operational domain",
    prompt: "Which operational domains matter most?",
    mode: "multiple",
    options: [
      { value: "policing", label: "Policing & Criminal Intelligence" },
      { value: "traffic", label: "Traffic & Police Operations" },
      { value: "borders", label: "Borders & Immigration" },
      { value: "justice", label: "Justice & Social Protection" },
      { value: "integrity", label: "Government Integrity & Intelligence" },
      { value: "crisis", label: "Crisis & Emergency Management" },
    ],
  },
  {
    id: "landscape",
    number: "03",
    title: "Technology landscape",
    prompt: "Where do your systems run today?",
    mode: "multiple",
    options: [
      { value: "on-premises", label: "On-premises data centers" },
      { value: "private-cloud", label: "Private cloud" },
      { value: "sovereign-cloud", label: "Sovereign or government cloud" },
      { value: "public-cloud", label: "Public cloud" },
      { value: "hybrid", label: "Hybrid" },
      { value: "unsure", label: "Not sure" },
    ],
  },
  {
    id: "maturity",
    number: "04",
    title: "Data maturity",
    prompt: "How would you describe your current data maturity?",
    mode: "single",
    options: [
      { value: "fragmented", label: "Fragmented", hint: "Data sits in separate systems with limited sharing" },
      { value: "consolidating", label: "Consolidating", hint: "Key data is being brought together" },
      { value: "integrated", label: "Integrated", hint: "Core data is integrated and governed" },
      { value: "analytical", label: "Analytics-driven", hint: "Analysis regularly informs decisions" },
      { value: "ai-enabled", label: "AI-enabled", hint: "Models support operations today" },
    ],
  },
  {
    id: "challenges",
    number: "05",
    title: "Operational challenges",
    prompt: "Which challenges are most pressing?",
    mode: "multiple",
    options: [
      { value: "fragmented-data", label: "Fragmented data across systems" },
      { value: "manual-work", label: "Manual case and evidence handling" },
      { value: "evidence-volume", label: "Growing digital evidence volumes" },
      { value: "analytical-capacity", label: "Limited analytical capacity" },
      { value: "slow-decisions", label: "Slow decision cycles" },
      { value: "resource-planning", label: "Resource planning under uncertainty" },
      { value: "integrity-risk", label: "Fraud and integrity risks" },
      { value: "crisis-preparedness", label: "Crisis preparedness" },
    ],
  },
  {
    id: "analytics",
    number: "06",
    title: "Analytical capabilities",
    prompt: "Which analytical capabilities exist today?",
    mode: "multiple",
    options: [
      { value: "reporting", label: "Reporting and dashboards" },
      { value: "link-analysis", label: "Link analysis" },
      { value: "gis", label: "GIS and spatial analysis" },
      { value: "forensics", label: "Digital forensics tools" },
      { value: "data-science", label: "Data science team" },
      { value: "models-in-production", label: "Models in production" },
      { value: "none", label: "None yet" },
    ],
  },
  {
    id: "priorities",
    number: "07",
    title: "Strategic priorities",
    prompt: "Choose up to three strategic priorities.",
    mode: "multiple",
    maxSelections: 3,
    options: [
      { value: "intelligence-led", label: "Intelligence-led operations" },
      { value: "investigations", label: "Faster investigations" },
      { value: "borders", label: "Border efficiency and security" },
      { value: "responsible-ai", label: "Responsible AI governance" },
      { value: "workforce", label: "Workforce enablement" },
      { value: "resources", label: "Resource optimization" },
      { value: "public-trust", label: "Public safety and trust" },
      { value: "resilience", label: "Crisis resilience" },
    ],
  },
];
