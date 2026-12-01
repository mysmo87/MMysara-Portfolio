import { domainById } from "@/content/domains";
import { solutions } from "@/content/solutions";
import { technologies } from "@/content/technologies";
import type { DomainId } from "@/content/types";
import { normalizeText } from "../crypto";

/**
 * Local, explainable knowledge classification. Runs on sanitized text only.
 * Administrators can correct every label during review.
 */

export const KNOWLEDGE_TYPES = {
  business_challenge: { label: "Business challenge", heading: ["challenge", "problem", "background", "context", "current situation", "pain points", "as-is"], body: ["challenge", "difficult", "lack", "fragmented", "manual", "backlog", "delay", "inefficien", "limited", "struggle", "silo"] },
  proposed_solution: { label: "Proposed solution", heading: ["proposed solution", "solution overview", "our solution", "proposed approach", "solution description", "executive summary"], body: ["proposed solution", "we propose", "the solution will", "will provide", "platform will", "capability will"] },
  functional_requirement: { label: "Functional requirement", heading: ["functional requirement", "functional specification", "use case", "user stor", "features"], body: ["shall allow", "must allow", "users can", "user shall", "the system shall", "ability to", "functional"] },
  technical_requirement: { label: "Technical requirement", heading: ["technical requirement", "non-functional", "nfr", "performance", "availability", "scalability", "security requirement"], body: ["shall support", "must support", "latency", "throughput", "availability", "uptime", "concurrent", "encryption", "high availability", "disaster recovery"] },
  solution_architecture: { label: "Solution architecture", heading: ["architecture", "solution design", "technical design", "components", "logical view", "deployment view"], body: ["architecture", "layer", "component", "microservice", "api gateway", "deployment", "kubernetes", "container", "data lake", "integration layer"] },
  analytical_methodology: { label: "Analytical methodology", heading: ["analytic", "methodology", "approach to analysis", "analysis approach"], body: ["link analysis", "network analysis", "entity resolution", "geospatial", "hotspot", "time series", "statistical", "clustering", "scoring", "pattern"] },
  ai_ml_technique: { label: "AI and machine learning", heading: ["artificial intelligence", "machine learning", "ai model", "models", "nlp"], body: ["machine learning", "deep learning", "neural", "classification model", "nlp", "natural language", "computer vision", "llm", "language model", "retrieval-augmented", "embedding", "predictive model", "anomaly detection", "ocr", "speech-to-text"] },
  data_requirement: { label: "Data requirement", heading: ["data requirement", "data sources", "data model", "data management", "data quality"], body: ["data source", "dataset", "records", "data quality", "data model", "master data", "historical data", "data feed"] },
  integration_approach: { label: "Integration approach", heading: ["integration", "interfaces", "interoperability"], body: ["integrat", "interface", "api", "connector", "etl", "message bus", "kafka", "web service", "data exchange", "interoperab"] },
  implementation_methodology: { label: "Implementation methodology", heading: ["implementation", "delivery approach", "project approach", "phases", "work plan", "methodology", "mobilization", "rollout", "deployment plan"], body: ["phase", "sprint", "pilot", "rollout", "mobiliz", "iteration", "agile", "milestone", "go-live", "user acceptance", "training"] },
  governance_framework: { label: "Governance framework", heading: ["governance", "compliance", "ethics", "privacy", "data protection", "responsible ai", "oversight"], body: ["governance", "compliance", "audit", "privacy", "ethic", "oversight", "accountab", "lawful basis", "retention", "access control", "fairness", "bias"] },
  business_value: { label: "Expected business value", heading: ["benefits", "business value", "expected outcomes", "value proposition", "impact", "kpis"], body: ["benefit", "value", "improve", "reduce", "faster", "efficien", "outcome", "impact", "return on", "productivity"] },
  operational_consideration: { label: "Operational consideration", heading: ["operations", "operating model", "support", "maintenance", "service management", "change management"], body: ["operations", "operational", "support model", "maintenance", "service level", "sla", "staffing", "change management", "adoption", "24/7"] },
  technology_component: { label: "Technology component", heading: ["technology stack", "technology components", "products", "software", "hardware", "infrastructure"], body: ["server", "storage", "gpu", "database", "license", "software", "hardware", "platform", "cloud", "operating system"] },
} as const;

export type KnowledgeType = keyof typeof KNOWLEDGE_TYPES;

export const AXES = {
  business_value: "Business value",
  functional_capabilities: "Functional capabilities",
  technical_architecture: "Technical architecture",
  data_integration: "Data and integration",
  advanced_analytics: "Advanced analytics",
  artificial_intelligence: "Artificial intelligence",
  implementation_methodology: "Implementation methodology",
  governance: "Governance",
  technology_ecosystem: "Technology ecosystem",
} as const;

export type Axis = keyof typeof AXES;

const TYPE_TO_AXES: Record<KnowledgeType, Axis[]> = {
  business_challenge: ["business_value"],
  proposed_solution: ["functional_capabilities"],
  functional_requirement: ["functional_capabilities"],
  technical_requirement: ["technical_architecture"],
  solution_architecture: ["technical_architecture"],
  analytical_methodology: ["advanced_analytics"],
  ai_ml_technique: ["artificial_intelligence"],
  data_requirement: ["data_integration"],
  integration_approach: ["data_integration"],
  implementation_methodology: ["implementation_methodology"],
  governance_framework: ["governance"],
  business_value: ["business_value"],
  operational_consideration: ["implementation_methodology"],
  technology_component: ["technology_ecosystem"],
};

export const EVIDENCE_TYPES = {
  proposed_capability: "Proposed capability",
  established_methodology: "Established methodology",
  expected_benefit: "Expected benefit",
  verified_outcome: "Verified implementation outcome",
} as const;

export type EvidenceType = keyof typeof EVIDENCE_TYPES;

/** Explicit triggers that strongly indicate a portfolio solution. */
const TRIGGERS: Record<string, RegExp> = {
  "intelligent-investigation-management": /\b(case management|investigation management|investigative workflow|records management system|entity graph|lines of enquiry)\b/i,
  "digital-forensics-intelligence": /\b(digital forensic|forensic extraction|mobile forensic|device extraction|chain of custody|digital evidence)\b/i,
  "child-protection-exploitation-intelligence": /\b(child (sexual )?exploitation|csam|child abuse material|victim identification|child protection)\b/i,
  "cyber-financial-crime-intelligence": /\b(fraud|money laundering|financial crime|cybercrime|mule accounts?|suspicious transactions?|scam)\b/i,
  "narcotics-chemical-profiling": /\b(narcotic|drug profiling|chemical profil|spectra|spectral|gc-ms|ftir|raman)\b/i,
  "driver-risk-intelligence": /\b(driver risk|risky driving|traffic violations?|road safety|collision|speeding)\b/i,
  "police-operational-readiness": /\b(operational readiness|readiness|roster|deployment planning|fleet status)\b/i,
  "ghost-company-detection": /\b(ghost compan|shell compan|visa sponsorship|work permits?|sham compan)\b/i,
  "intelligent-passenger-pre-clearance": /\b(pre-?clearance|advance passenger|api\/pnr|pnr|passenger name record|targeting)\b/i,
  "passenger-flow-resource-optimization": /\b(passenger flow|passenger volumes?|queue|smart gates?|staffing forecast)\b/i,
  "open-source-intelligence-immigration": /\b(osint|open[- ]source intelligence|social media analysis|publicly available information)\b/i,
  "airport-digital-twin": /\b(digital twin|simulation|agent-based|discrete-event|terminal layout)\b/i,
  "judicial-case-duration-prediction": /\b(case duration|court|judicial|hearing|backlog of cases)\b/i,
  "child-wellbeing-intelligence": /\b(child wellbeing|child welfare|early intervention|social services|safeguarding children)\b/i,
  "procurement-integrity-intelligence": /\b(procurement|tender fraud|conflict of interest|vendor master|bid rigging|supplier)\b/i,
  "ai-knowledge-policy-advisor": /\b(policy assistant|knowledge assistant|retrieval-augmented|chatbot|policies and procedures|natural[- ]language questions?)\b/i,
  "disaster-crisis-intelligence": /\b(flood|disaster|crisis|emergency management|hazard|early warning|evacuation)\b/i,
};

const STOP = new Set("the a an and or of to in for on with by from as is are be will this that these those it its at into their our we you can may shall must not".split(" "));

const terms = (text: string): string[] =>
  normalizeText(text)
    .split(" ")
    .filter((t) => t.length > 2 && !STOP.has(t))
    .map((t) => t.replace(/(ations|ation|ions|ion|ings|ing|ers|ies|es|s)$/, (m) => (t.length - m.length >= 4 ? "" : m)));

const tf = (ts: string[]) => {
  const m = new Map<string, number>();
  for (const t of ts) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
};

// Solution profiles built from the portfolio content itself.
const profiles = solutions.map((s) => {
  const text = [
    s.name, s.name, s.valueStatement, s.overview.challenge, s.overview.capability, ...s.overview.value,
    ...s.underTheHood.dataSources, ...s.underTheHood.analyticalTechniques, ...s.underTheHood.aiCapabilities,
    ...s.underTheHood.integration,
  ].join(" ");
  return { slug: s.slug, domain: s.domain, tf: tf(terms(text)) };
});
const df = new Map<string, number>();
for (const p of profiles) for (const t of p.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
const idf = (t: string) => Math.log((profiles.length + 1) / ((df.get(t) ?? 0) + 1)) + 1;
const vec = (m: Map<string, number>) => {
  const v = new Map<string, number>();
  let norm = 0;
  for (const [t, c] of m) {
    const w = (1 + Math.log(c)) * idf(t);
    v.set(t, w);
    norm += w * w;
  }
  norm = Math.sqrt(norm) || 1;
  for (const [t, w] of v) v.set(t, w / norm);
  return v;
};
const profileVectors = profiles.map((p) => ({ ...p, v: vec(p.tf) }));

export interface Classification {
  knowledgeTypes: KnowledgeType[];
  solutions: string[];
  domains: DomainId[];
  axes: Axis[];
  technologies: string[];
  evidenceType: EvidenceType;
}

export function classify(text: string, path: string[] = []): Classification {
  const lower = text.toLowerCase();
  const heading = path.join(" ").toLowerCase();

  const typeScores = (Object.keys(KNOWLEDGE_TYPES) as KnowledgeType[]).map((k) => {
    const def = KNOWLEDGE_TYPES[k];
    let score = 0;
    for (const h of def.heading) if (heading.includes(h)) score += 3;
    for (const b of def.body) score += Math.min(3, lower.split(b).length - 1);
    return { k, score };
  });
  const best = Math.max(...typeScores.map((t) => t.score));
  const knowledgeTypes = best >= 2
    ? typeScores.filter((t) => t.score >= Math.max(2, best * 0.6)).sort((a, b) => b.score - a.score).slice(0, 3).map((t) => t.k)
    : (["proposed_solution"] as KnowledgeType[]);

  const sv = vec(tf(terms(`${path.join(" ")} ${text}`)));
  const solutionScores = profileVectors.map((p) => {
    let dot = 0;
    for (const [t, w] of sv) dot += w * (p.v.get(t) ?? 0);
    if (TRIGGERS[p.slug]?.test(text) || TRIGGERS[p.slug]?.test(heading)) dot += 0.3;
    return { slug: p.slug, domain: p.domain, score: dot };
  });
  const top = Math.max(...solutionScores.map((s) => s.score));
  const matched = solutionScores
    .filter((s) => s.score >= Math.max(0.16, top * 0.65))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const technologyIds = technologies
    .filter((t) => new RegExp(`(?<![\\p{L}])${t.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(text))
    .map((t) => t.id);

  const axes = new Set<Axis>(knowledgeTypes.flatMap((k) => TYPE_TO_AXES[k]));
  if (technologyIds.length) axes.add("technology_ecosystem");

  const evidenceType: EvidenceType = knowledgeTypes[0] === "business_value"
    ? "expected_benefit"
    : ["analytical_methodology", "implementation_methodology", "governance_framework"].includes(knowledgeTypes[0])
      ? "established_methodology"
      : "proposed_capability";

  return {
    knowledgeTypes,
    solutions: matched.map((m) => m.slug),
    domains: [...new Set(matched.map((m) => m.domain))],
    axes: [...axes],
    technologies: technologyIds,
    evidenceType,
  };
}

/** Coverage groups used by the dashboard matrix. */
export const COVERAGE_GROUPS: Record<"business" | "technical" | "implementation", KnowledgeType[]> = {
  business: ["business_challenge", "business_value", "proposed_solution"],
  technical: ["solution_architecture", "technical_requirement", "functional_requirement", "data_requirement", "integration_approach", "ai_ml_technique", "analytical_methodology", "technology_component"],
  implementation: ["implementation_methodology", "governance_framework", "operational_consideration"],
};

const REFERENCE_LABEL: Partial<Record<KnowledgeType, string>> = {
  business_challenge: "Business Context",
  proposed_solution: "Solution Overview",
  functional_requirement: "Functional Capabilities",
  technical_requirement: "Technical Requirements",
  solution_architecture: "Solution Architecture",
  analytical_methodology: "Analytical Framework",
  ai_ml_technique: "AI Techniques",
  data_requirement: "Data Requirements",
  integration_approach: "Integration Approach",
  implementation_methodology: "Implementation Approach",
  governance_framework: "Governance Framework",
  business_value: "Business Value",
  operational_consideration: "Operating Model",
  technology_component: "Technology Components",
};

/** Anonymised public reference, e.g. "Digital Forensics Intelligence · Technical Methodology". */
export function publicReference(solutionSlugs: string[], domains: string[], types: KnowledgeType[]): string {
  const sol = solutions.find((s) => s.slug === solutionSlugs[0]);
  const subject = sol?.name ?? (domains[0] ? domainById(domains[0] as DomainId).name : "Intelligence Modernization");
  return `${subject} · ${REFERENCE_LABEL[types[0]] ?? "Solution Overview"}`;
}
