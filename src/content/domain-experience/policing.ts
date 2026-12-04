import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const policing: DomainExperience = {
  id: "policing",
  status: "draft",
  photo: {
    src: "/images/domains/policing.jpg",
    alt: "Close-up of the ridges of a fingerprint",
    credit: { author: "Jovonni Pharr", license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/", page: "https://commons.wikimedia.org/wiki/File:Finger_Print_Zoom_01_(203533181).jpeg", changes: "watermark removed" },
  },
  headline: "From scattered records to connected intelligence.",
  overview:
    "Investigations now span devices, financial flows, laboratories and borders. The opportunity is to connect cases, evidence and entities lawfully and traceably, so investigators spend less time searching and more time judging what the evidence means.",
  figures: [
    { value: "458,000", label: "intentional homicides worldwide in 2021, an exceptionally lethal year", source: SOURCES.unodcHomicide },
    { value: "821", label: "criminal networks analyzed by Europol as the most threatening in the EU", source: SOURCES.europolNetworks },
  ],
  challenges: [
    {
      title: "Evidence lives in silos",
      body: "Case files, forensic results, device extractions and intelligence reports sit in separate systems, so links between related cases surface late or not at all.",
    },
    {
      title: "Digital volumes outpace review",
      body: "A single seized phone can hold more material than an investigator can read in weeks, and backlogs delay charging decisions and victim safeguarding.",
    },
    {
      title: "Crime crosses jurisdictions",
      body: "Organized and financial crime moves across borders and platforms faster than information sharing agreements and manual requests allow.",
    },
    {
      title: "Trust depends on traceability",
      body: "Every inference must be explainable in court: provenance, chain of custody and human review cannot be added after the fact.",
    },
  ],
  architecture: {
    title: "Connected investigation intelligence",
    summary:
      "An illustrative, vendor-neutral flow showing how lawfully obtained records become connected, reviewable intelligence while provenance and human oversight are kept throughout.",
    nodes: [
      { id: "cases", label: "Case & incident records", lane: "sources", detail: "Reports, statements, tasks and outcomes from existing case and records management systems." },
      { id: "devices", label: "Digital evidence", lane: "sources", detail: "Lawful extractions from phones, computers and cloud accounts, plus media seized under warrant.", solutions: ["digital-forensics-intelligence", "child-protection-exploitation-intelligence"] },
      { id: "finance", label: "Financial intelligence", lane: "sources", detail: "Suspicious transaction reports and financial records shared through authorized channels.", solutions: ["cyber-financial-crime-intelligence"] },
      { id: "lab", label: "Forensic laboratory results", lane: "sources", detail: "Chemical, biometric and trace evidence results, including drug profiling.", solutions: ["narcotics-chemical-profiling"] },
      { id: "ingest", label: "Lawful ingestion & provenance", lane: "integration", detail: "Records each item's legal basis, source and hash on arrival, so chain of custody is preserved from the first step." },
      { id: "resolve", label: "Entity resolution", lane: "integration", detail: "Recognizes when differently recorded names, phones, vehicles or accounts refer to the same real-world entity, with confidence scores for analyst review." },
      { id: "graph", label: "Investigation data platform", lane: "platform", detail: "A secure store of cases, evidence and entities as a connected graph, hosted on the organization's chosen infrastructure.", solutions: ["intelligent-investigation-management"] },
      { id: "links", label: "Link & network analysis", lane: "analytics", detail: "Reveals shared identifiers, central figures and clusters across cases.", solutions: ["intelligent-investigation-management", "cyber-financial-crime-intelligence"] },
      { id: "triage", label: "AI-assisted triage", lane: "analytics", detail: "Classifies and prioritizes large volumes of media and text so specialists review the most relevant material first.", solutions: ["digital-forensics-intelligence", "child-protection-exploitation-intelligence"] },
      { id: "profiles", label: "Pattern & profile matching", lane: "analytics", detail: "Compares modus operandi, chemical signatures or transaction patterns to suggest possibly related cases.", solutions: ["narcotics-chemical-profiling", "cyber-financial-crime-intelligence"] },
      { id: "workspace", label: "Investigator workspace", lane: "operations", detail: "Where investigators review suggested links, record decisions and task follow-up enquiries." },
      { id: "products", label: "Intelligence products", lane: "operations", detail: "Briefings, network charts and assessments for supervisors and partner agencies." },
      { id: "audit", label: "Access control & audit trail", lane: "governance", detail: "Role-based access, need-to-know compartments and a complete log of who viewed or changed what." },
      { id: "review", label: "Human review of AI outputs", lane: "governance", detail: "Every machine suggestion is a lead for a person to verify, never a decision." },
    ],
    flows: [
      { from: "cases", to: "ingest" },
      { from: "devices", to: "ingest" },
      { from: "finance", to: "ingest" },
      { from: "lab", to: "ingest" },
      { from: "ingest", to: "resolve" },
      { from: "resolve", to: "graph" },
      { from: "graph", to: "links" },
      { from: "graph", to: "triage" },
      { from: "graph", to: "profiles" },
      { from: "links", to: "workspace" },
      { from: "triage", to: "workspace" },
      { from: "profiles", to: "workspace" },
      { from: "workspace", to: "products" },
    ],
    steps: [
      {
        title: "Capture lawfully",
        body: "Records, device extractions, financial reports and lab results arrive with their legal basis, source and integrity hash recorded.",
        nodes: ["cases", "devices", "finance", "lab", "ingest"],
        flows: ["cases>ingest", "devices>ingest", "finance>ingest", "lab>ingest"],
      },
      {
        title: "Resolve entities",
        body: "People, phones, vehicles, accounts and places recorded differently across sources are matched into single profiles, with confidence scores an analyst can check.",
        nodes: ["ingest", "resolve", "graph"],
        flows: ["ingest>resolve", "resolve>graph"],
      },
      {
        title: "Analyze at scale",
        body: "Network analysis, AI-assisted triage and pattern matching work across the connected data, surfacing leads rather than conclusions.",
        nodes: ["graph", "links", "triage", "profiles"],
        flows: ["graph>links", "graph>triage", "graph>profiles"],
      },
      {
        title: "Investigators decide",
        body: "Suggested links and prioritized material reach the investigator workspace, where people review them, record decisions and produce intelligence products.",
        nodes: ["links", "triage", "profiles", "workspace", "products"],
        flows: ["links>workspace", "triage>workspace", "profiles>workspace", "workspace>products"],
      },
      {
        title: "Govern every step",
        body: "Access control, audit trails and mandatory human review apply across the whole flow, so every inference can be explained and challenged.",
        nodes: ["audit", "review", "workspace"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "EncroChat: analysis of encrypted communications at scale",
      publisher: "Europol",
      summary:
        "French and Dutch authorities, supported by Europol, reported more than 6,500 arrests and close to EUR 900 million seized after dismantling the EncroChat encrypted communications network.",
      relevance: "Shows what becomes possible when large volumes of lawfully obtained data can be analyzed and shared across jurisdictions.",
      solutions: ["intelligent-investigation-management", "digital-forensics-intelligence"],
      source: SOURCES.europolEncroChat,
    },
    {
      title: "goCASE: case management for investigative agencies",
      publisher: "UNODC",
      summary:
        "UNODC provides goCASE, an integrated investigative case management and analysis tool for government law enforcement, investigative and prosecution agencies of UN Member States.",
      relevance: "An example of structured case management and analysis designed for investigative workflows.",
      solutions: ["intelligent-investigation-management"],
      source: SOURCES.unodcGoCase,
    },
    {
      title: "goAML: software for financial intelligence units",
      publisher: "UNODC",
      summary:
        "UNODC's goAML is an integrated software solution developed specifically for financial intelligence units to receive and analyze financial reports.",
      relevance: "Illustrates how financial intelligence can be captured in structured form for analysis.",
      solutions: ["cyber-financial-crime-intelligence"],
      source: SOURCES.unodcGoAml,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "Connect",
      timeframe: "0–12 months",
      items: [
        "Agree a common data model for cases, evidence and entities",
        "Pilot entity resolution and link analysis on one priority crime type",
        "Establish provenance, audit and human-review rules before scaling",
      ],
    },
    {
      id: "next",
      label: "Scale",
      timeframe: "1–3 years",
      items: [
        "Extend AI-assisted triage to digital evidence backlogs",
        "Share intelligence products with partner agencies under agreed controls",
        "Measure investigative timeliness and quality against a baseline",
      ],
    },
    {
      id: "later",
      label: "Anticipate",
      timeframe: "3–5 years",
      items: [
        "Use network-level insight to disrupt organized crime earlier",
        "Combine financial, digital and forensic intelligence routinely",
        "Keep governance current as legal frameworks for AI evolve",
      ],
    },
  ],
};
