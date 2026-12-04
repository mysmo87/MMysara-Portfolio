import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const borders: DomainExperience = {
  id: "borders",
  status: "draft",
  photo: {
    src: "/images/domains/borders.jpg",
    alt: "Aircraft gates at an airport at night, seen in a long exposure",
    credit: { author: "Andrew Heneen", license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:Airside_F_at_Tampa_International_Airport_nighttime_long_exposure.jpg", changes: "signs and an airline marking blurred" },
  },
  headline: "Facilitate the many, focus on the few.",
  overview:
    "Border agencies must keep legitimate travel and trade moving while identifying the small number of people, companies and movements that need closer attention. Intelligence used before arrival, rather than at the counter, makes both possible.",
  figures: [
    { value: "304 million", label: "international migrants in 2024, 3.7% of the world's population (UN DESA)", source: SOURCES.unMigration },
  ],
  challenges: [
    {
      title: "Volumes keep rising",
      body: "Passenger and visa numbers grow faster than staff and infrastructure, so manual checks become queues.",
    },
    {
      title: "Risk hides in plain sight",
      body: "Shell companies, forged documents and facilitation networks look legitimate one record at a time.",
    },
    {
      title: "Capacity is planned on averages",
      body: "Staffing and lanes are often set from historical averages rather than forecasts of actual demand.",
    },
    {
      title: "Facilitation and rights must coexist",
      body: "Any screening has to respect privacy and non-discrimination while remaining effective.",
    },
  ],
  architecture: {
    title: "Intelligence before arrival",
    summary:
      "An illustrative, vendor-neutral flow showing how advance information, company registers and operational data support risk-based facilitation and capacity planning.",
    nodes: [
      { id: "api", label: "Advance passenger data", lane: "sources", detail: "Advance passenger information and passenger name records received under national law.", solutions: ["intelligent-passenger-pre-clearance"] },
      { id: "visa", label: "Visa & residency records", lane: "sources", detail: "Applications, permits and sponsorship records." },
      { id: "registry", label: "Company & sponsor registers", lane: "sources", detail: "Commercial registers and sponsorship data used to verify employers and sponsors.", solutions: ["ghost-company-detection"] },
      { id: "ops", label: "Flow & sensor data", lane: "sources", detail: "Queue counts, gate events and flight schedules.", solutions: ["passenger-flow-resource-optimization", "airport-digital-twin"] },
      { id: "osint", label: "Lawful open sources", lane: "sources", detail: "Publicly available information collected under clear legal authority.", solutions: ["open-source-intelligence-immigration"] },
      { id: "integrate", label: "Identity & data integration", lane: "integration", detail: "Matches travelers, sponsors and companies across sources with confidence scores." },
      { id: "platform", label: "Border intelligence platform", lane: "platform", detail: "A governed store for border data on the organization's chosen infrastructure, with strict retention rules." },
      { id: "screen", label: "Risk indicators & watchlists", lane: "analytics", detail: "Applies approved indicators and watchlist checks to identify the few cases that need review.", solutions: ["intelligent-passenger-pre-clearance"] },
      { id: "network", label: "Company network analysis", lane: "analytics", detail: "Finds shared directors, addresses and sponsorship patterns that suggest shell or ghost companies.", solutions: ["ghost-company-detection"] },
      { id: "twin", label: "Flow forecasting & digital twin", lane: "analytics", detail: "Forecasts passenger demand and simulates staffing and lane options.", solutions: ["passenger-flow-resource-optimization", "airport-digital-twin"] },
      { id: "officer", label: "Officer review queue", lane: "operations", detail: "Officers review flagged cases with the reasons shown; most travelers are never flagged." },
      { id: "plan", label: "Capacity & staffing plan", lane: "operations", detail: "Rosters and lane openings aligned with forecast demand." },
      { id: "rights", label: "Privacy & non-discrimination safeguards", lane: "governance", detail: "Indicator review, data minimization and protection against discriminatory profiling." },
      { id: "oversight", label: "Audit & redress", lane: "governance", detail: "Logged decisions and a route for travelers to challenge outcomes." },
    ],
    flows: [
      { from: "api", to: "integrate" },
      { from: "visa", to: "integrate" },
      { from: "registry", to: "integrate" },
      { from: "osint", to: "integrate" },
      { from: "ops", to: "platform" },
      { from: "integrate", to: "platform" },
      { from: "platform", to: "screen" },
      { from: "platform", to: "network" },
      { from: "platform", to: "twin" },
      { from: "screen", to: "officer" },
      { from: "network", to: "officer" },
      { from: "twin", to: "plan" },
    ],
    steps: [
      {
        title: "Know before arrival",
        body: "Advance passenger data, visa records, company registers and lawful open sources are received under clear legal authority.",
        nodes: ["api", "visa", "registry", "osint", "integrate"],
        flows: ["api>integrate", "visa>integrate", "registry>integrate", "osint>integrate"],
      },
      {
        title: "Integrate identities",
        body: "Travelers, sponsors and companies are matched across sources and stored with strict retention rules; flow data joins for planning.",
        nodes: ["integrate", "ops", "platform"],
        flows: ["integrate>platform", "ops>platform"],
      },
      {
        title: "Assess risk and demand",
        body: "Approved indicators flag the few cases needing review, network analysis exposes suspicious company patterns, and forecasting estimates demand.",
        nodes: ["platform", "screen", "network", "twin"],
        flows: ["platform>screen", "platform>network", "platform>twin"],
      },
      {
        title: "Officers and planners act",
        body: "Officers review flagged cases with reasons shown, while planners align staff and lanes with forecast demand.",
        nodes: ["screen", "network", "twin", "officer", "plan"],
        flows: ["screen>officer", "network>officer", "twin>plan"],
      },
      {
        title: "Protect rights throughout",
        body: "Indicator reviews, data minimization, audit and redress keep screening lawful, proportionate and challengeable.",
        nodes: ["rights", "oversight"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "goTravel: advance passenger information for Member States",
      publisher: "UN Office of Counter-Terrorism",
      summary:
        "The UN Countering Terrorist Travel Programme helps Member States use Advance Passenger Information and Passenger Name Record data to detect and counter terrorism and serious crime, through its goTravel software.",
      relevance: "A public reference for risk-based use of passenger data before travel, within a human-rights framework.",
      solutions: ["intelligent-passenger-pre-clearance"],
      source: SOURCES.unGoTravel,
    },
    {
      title: "How criminal networks abuse legal business structures",
      publisher: "Europol",
      summary:
        "Europol's report 'Leveraging legitimacy' examines how the EU's most threatening criminal networks use legal business structures to support their activities.",
      relevance: "Explains why company and sponsor networks deserve analysis, not only individual records.",
      solutions: ["ghost-company-detection"],
      source: SOURCES.europolLegitimacy,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "Integrate",
      timeframe: "0–12 months",
      items: [
        "Connect advance passenger, visa and sponsor data under one governance model",
        "Pilot company network analysis on sponsorship cases",
        "Forecast demand for one terminal or crossing",
      ],
    },
    {
      id: "next",
      label: "Facilitate",
      timeframe: "1–3 years",
      items: [
        "Move routine checks before arrival so most travelers pass faster",
        "Plan staffing from forecasts rather than averages",
        "Review indicators regularly for effectiveness and fairness",
      ],
    },
    {
      id: "later",
      label: "Simulate",
      timeframe: "3–5 years",
      items: [
        "Use a digital twin to test layouts and policies before changing them",
        "Share risk insight with trusted international partners",
        "Adapt safeguards as biometric and travel standards evolve",
      ],
    },
  ],
};
