import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const justice: DomainExperience = {
  id: "justice",
  status: "draft",
  photo: {
    src: "/images/domains/justice.jpg",
    alt: "A gavel resting on a courtroom bench",
    credit: { author: "U.S. Air Force photo by Airman 1st Class Grace Lee", license: "Public domain", licenseUrl: "https://commons.wikimedia.org/wiki/File:Air_Force_gavel_(cropped).JPG", page: "https://commons.wikimedia.org/wiki/File:Air_Force_gavel_(cropped).JPG", changes: "lettering on the bench blurred" },
  },
  headline: "Timely justice and earlier support for those at risk.",
  overview:
    "Courts and social services both carry heavy caseloads with limited visibility of what lies ahead. Better use of existing data can help plan court capacity and identify children and families who need support sooner, always with professionals making the decisions.",
  figures: [
    { value: "11.5 million", label: "people estimated to be held in penal institutions worldwide", source: SOURCES.wpb },
    { value: "Up to 1 billion", label: "children aged 2–17 estimated to have experienced violence or neglect in the past year", source: SOURCES.whoChildren },
  ],
  challenges: [
    {
      title: "Backlogs build silently",
      body: "Case durations grow before anyone notices, and planning relies on last year's numbers.",
    },
    {
      title: "Signals are spread across agencies",
      body: "Early signs that a child is at risk often sit in separate health, education, police and social care records.",
    },
    {
      title: "Professionals are stretched",
      body: "Judges, case officers and social workers spend time assembling information instead of using it.",
    },
    {
      title: "The stakes demand caution",
      body: "Decisions about liberty and family life require transparency, fairness and the right to challenge.",
    },
  ],
  architecture: {
    title: "Planning justice and protecting children",
    summary:
      "An illustrative, vendor-neutral flow showing how court and social care data can support capacity planning and earlier help, with professional judgment at the center.",
    nodes: [
      { id: "court", label: "Court case records", lane: "sources", detail: "Filings, hearings, adjournments and outcomes.", solutions: ["judicial-case-duration-prediction"] },
      { id: "care", label: "Social care case records", lane: "sources", detail: "Referrals, assessments and support plans.", solutions: ["child-wellbeing-intelligence"] },
      { id: "partners", label: "Partner agency signals", lane: "sources", detail: "Information shared lawfully by schools, health and police." },
      { id: "share", label: "Lawful data sharing", lane: "integration", detail: "Agreements and technical controls that share only what is necessary for a defined purpose." },
      { id: "platform", label: "Justice & social data platform", lane: "platform", detail: "A governed store with strict access controls on the organization's chosen infrastructure." },
      { id: "duration", label: "Case duration forecasting", lane: "analytics", detail: "Estimates likely case duration and future workload to support listing and resourcing.", solutions: ["judicial-case-duration-prediction"] },
      { id: "wellbeing", label: "Wellbeing risk indicators", lane: "analytics", detail: "Combines signals to suggest which families may benefit from earlier support, for a professional to assess.", solutions: ["child-wellbeing-intelligence"] },
      { id: "listing", label: "Court planning view", lane: "operations", detail: "Helps court leaders plan sessions and staff against forecast demand." },
      { id: "casework", label: "Case worker prompts", lane: "operations", detail: "Prompts a social worker to review a family's situation; the professional decides what happens next." },
      { id: "ethics", label: "Ethics & fairness review", lane: "governance", detail: "Independent review of models for bias, with published principles." },
      { id: "explain", label: "Explainability & challenge", lane: "governance", detail: "Clear reasons for every prompt and a way for people to challenge decisions." },
    ],
    flows: [
      { from: "court", to: "share" },
      { from: "care", to: "share" },
      { from: "partners", to: "share" },
      { from: "share", to: "platform" },
      { from: "platform", to: "duration" },
      { from: "platform", to: "wellbeing" },
      { from: "duration", to: "listing" },
      { from: "wellbeing", to: "casework" },
    ],
    steps: [
      {
        title: "Share only what is needed",
        body: "Court, social care and partner records are shared under agreements that limit use to a defined purpose.",
        nodes: ["court", "care", "partners", "share"],
        flows: ["court>share", "care>share", "partners>share"],
      },
      {
        title: "Protect the data",
        body: "Shared data lands in a governed platform with strict access, retention and audit controls.",
        nodes: ["share", "platform"],
        flows: ["share>platform"],
      },
      {
        title: "Look ahead",
        body: "Forecasting estimates case durations and workload; wellbeing indicators suggest where earlier support may help.",
        nodes: ["platform", "duration", "wellbeing"],
        flows: ["platform>duration", "platform>wellbeing"],
      },
      {
        title: "Professionals decide",
        body: "Court leaders plan capacity, and social workers receive prompts to review, never automatic decisions.",
        nodes: ["duration", "wellbeing", "listing", "casework"],
        flows: ["duration>listing", "wellbeing>casework"],
      },
      {
        title: "Keep it fair and explainable",
        body: "Ethics review, explainability and a route to challenge apply to every model and prompt.",
        nodes: ["ethics", "explain"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "Primero: open-source child protection case management",
      publisher: "UNICEF",
      summary:
        "UNICEF describes Primero, a digital case management system used by social workers; in Cambodia alone, around 12,000 gender-based violence and child protection cases are registered in it.",
      relevance: "Shows how structured case management helps social workers track and monitor developments for vulnerable children.",
      solutions: ["child-wellbeing-intelligence"],
      source: SOURCES.unicefPrimero,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "Understand",
      timeframe: "0–12 months",
      items: [
        "Build a reliable view of current caseloads and durations",
        "Agree lawful data sharing for one child-protection pathway",
        "Publish principles for any predictive tool",
      ],
    },
    {
      id: "next",
      label: "Support",
      timeframe: "1–3 years",
      items: [
        "Use duration forecasts in court planning",
        "Pilot wellbeing prompts with professional review and evaluation",
        "Measure effects on timeliness and outcomes",
      ],
    },
    {
      id: "later",
      label: "Prevent",
      timeframe: "3–5 years",
      items: [
        "Shift resources toward earlier help across agencies",
        "Give citizens clearer visibility of their case progress",
        "Review models independently on a regular cycle",
      ],
    },
  ],
};
