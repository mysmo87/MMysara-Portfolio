import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const integrity: DomainExperience = {
  id: "integrity",
  status: "draft",
  headline: "Protect public resources, make knowledge usable.",
  overview:
    "Public procurement is one of the largest areas of government spending and one of the most exposed to fraud and corruption. Data analytics can highlight risky patterns early, while AI can make approved policies and knowledge easier for staff to find and apply.",
  figures: [
    { value: "13–20%", label: "of GDP: the typical share of public procurement (World Bank)", source: SOURCES.worldBankProcurement },
    { value: "10–25%", label: "of a public contract's value may be lost to corruption (UNODC estimate cited by the World Bank)", source: SOURCES.worldBankProcurement },
    { value: "42", label: "global average Corruption Perceptions Index score out of 100; more than two-thirds of countries score below 50", source: SOURCES.cpi2025 },
  ],
  challenges: [
    {
      title: "Red flags are buried in volume",
      body: "Thousands of tenders and payments make it hard to spot collusion, split contracts or conflicts of interest.",
    },
    {
      title: "Data sits with different owners",
      body: "Procurement, payments, company and asset data are held by different bodies and rarely joined.",
    },
    {
      title: "Policy knowledge is hard to find",
      body: "Staff spend time searching long regulations and circulars for the answer to a simple question.",
    },
    {
      title: "Alerts need due process",
      body: "A risk score is not evidence: investigations must remain fair, documented and proportionate.",
    },
  ],
  architecture: {
    title: "Integrity analytics and trusted knowledge",
    summary:
      "An illustrative, vendor-neutral flow showing how procurement and company data support risk-based audit, and how approved documents power a grounded policy assistant.",
    nodes: [
      { id: "tenders", label: "Tenders & contracts", lane: "sources", detail: "Procurement notices, bids, awards and amendments.", solutions: ["procurement-integrity-intelligence"] },
      { id: "payments", label: "Payments & invoices", lane: "sources", detail: "Financial system records linked to contracts." },
      { id: "companies", label: "Company & ownership data", lane: "sources", detail: "Registers and beneficial ownership information where available." },
      { id: "policies", label: "Approved policies & guidance", lane: "sources", detail: "Laws, regulations, circulars and internal guidance approved for use.", solutions: ["ai-knowledge-policy-advisor"] },
      { id: "link", label: "Data linkage & standards", lane: "integration", detail: "Links contracts, payments and companies, ideally using open data standards." },
      { id: "index", label: "Document indexing", lane: "integration", detail: "Splits approved documents into searchable, cited passages." },
      { id: "platform", label: "Integrity data platform", lane: "platform", detail: "A governed store for integrity data and the knowledge index on the organization's chosen infrastructure." },
      { id: "redflags", label: "Red-flag indicators", lane: "analytics", detail: "Highlights patterns such as single bidding, unusual pricing or shared addresses.", solutions: ["procurement-integrity-intelligence"] },
      { id: "assistant", label: "Grounded AI assistant", lane: "analytics", detail: "Answers staff questions using approved documents only, with citations.", solutions: ["ai-knowledge-policy-advisor"] },
      { id: "audit", label: "Risk-based audit queue", lane: "operations", detail: "Auditors and investigators prioritize reviews by risk, with reasons shown." },
      { id: "staff", label: "Staff knowledge access", lane: "operations", detail: "Employees get quick, cited answers to policy questions." },
      { id: "dueprocess", label: "Due process & documentation", lane: "governance", detail: "Alerts trigger human review, never automatic sanctions." },
      { id: "source", label: "Source control & approval", lane: "governance", detail: "Only approved documents reach the assistant, and answers cite them." },
    ],
    flows: [
      { from: "tenders", to: "link" },
      { from: "payments", to: "link" },
      { from: "companies", to: "link" },
      { from: "policies", to: "index" },
      { from: "link", to: "platform" },
      { from: "index", to: "platform" },
      { from: "platform", to: "redflags" },
      { from: "platform", to: "assistant" },
      { from: "redflags", to: "audit" },
      { from: "assistant", to: "staff" },
    ],
    steps: [
      {
        title: "Join the money trail",
        body: "Tenders, payments and company data are linked so a contract can be followed from notice to payment.",
        nodes: ["tenders", "payments", "companies", "link"],
        flows: ["tenders>link", "payments>link", "companies>link"],
      },
      {
        title: "Index approved knowledge",
        body: "Approved policies and guidance are split into cited passages; nothing unapproved is indexed.",
        nodes: ["policies", "index"],
        flows: ["policies>index"],
      },
      {
        title: "Store and govern",
        body: "Both the linked data and the knowledge index sit in one governed platform.",
        nodes: ["link", "index", "platform"],
        flows: ["link>platform", "index>platform"],
      },
      {
        title: "Highlight risk, answer questions",
        body: "Red-flag indicators prioritize audits, and a grounded assistant answers staff questions with citations.",
        nodes: ["platform", "redflags", "assistant", "audit", "staff"],
        flows: ["platform>redflags", "platform>assistant", "redflags>audit", "assistant>staff"],
      },
      {
        title: "Keep it fair and sourced",
        body: "Alerts lead to documented human review, and the assistant only uses approved sources.",
        nodes: ["dueprocess", "source"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "ProZorro: open e-procurement in Ukraine",
      publisher: "Open Contracting Partnership",
      summary:
        "The Open Contracting Partnership reports that by March 2016 more than 3,900 governmental organizations had joined Ukraine's ProZorro pilot, saving more than UAH 1.5 billion (around US$55 million).",
      relevance: "Shows how open, structured procurement data enables both transparency and analysis.",
      solutions: ["procurement-integrity-intelligence"],
      source: SOURCES.prozorro,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "See",
      timeframe: "0–12 months",
      items: [
        "Link procurement and payment data for priority categories",
        "Agree an initial set of red-flag indicators with auditors",
        "Pilot a grounded policy assistant on approved guidance",
      ],
    },
    {
      id: "next",
      label: "Prioritize",
      timeframe: "1–3 years",
      items: [
        "Use risk scores to plan audits, with documented review",
        "Add ownership data to detect conflicts of interest",
        "Extend the assistant to more departments with usage review",
      ],
    },
    {
      id: "later",
      label: "Prevent",
      timeframe: "3–5 years",
      items: [
        "Flag risks before contracts are awarded",
        "Publish open contracting data where policy allows",
        "Keep knowledge current with a clear approval workflow",
      ],
    },
  ],
};
