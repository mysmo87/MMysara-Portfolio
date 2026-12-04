import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const traffic: DomainExperience = {
  id: "traffic",
  status: "draft",
  photo: {
    src: "/images/domains/traffic.jpg",
    alt: "Light trails from traffic on a highway at night",
    credit: { author: "Jamie Street", license: "CC0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/", page: "https://commons.wikimedia.org/wiki/File:Highway_light_trains_at_night_(Unsplash).jpg" },
  },
  headline: "Safer roads and ready forces, guided by evidence.",
  overview:
    "Road safety and police operations both depend on putting limited resources where risk is highest. Combining crash, enforcement and operational data helps leaders target prevention, plan deployments and measure what works.",
  figures: [
    { value: "1.16 million", label: "people die each year as a result of road traffic crashes", source: SOURCES.whoRoad },
    { value: "5–29", label: "age range for which road traffic injuries are the leading cause of death", source: SOURCES.whoRoad },
    { value: "3%", label: "of gross domestic product: what road crashes cost most countries", source: SOURCES.whoRoad },
  ],
  challenges: [
    {
      title: "Risk is unevenly spread",
      body: "A small share of drivers, routes and times accounts for a large share of serious crashes, but data rarely shows where to intervene first.",
    },
    {
      title: "Enforcement is reactive",
      body: "Patrols and cameras are often allocated by habit rather than by evidence about where they would prevent the most harm.",
    },
    {
      title: "Readiness is hard to see",
      body: "Staffing, training, equipment and fleet status sit in different systems, so commanders lack a single view of operational readiness.",
    },
    {
      title: "Impact is rarely measured",
      body: "Without consistent baselines it is difficult to show which interventions actually reduced risk.",
    },
  ],
  architecture: {
    title: "Evidence-led road safety and readiness",
    summary:
      "An illustrative, vendor-neutral flow linking road safety and operational data to risk insight, targeted prevention and readiness planning.",
    nodes: [
      { id: "crashes", label: "Crash & injury records", lane: "sources", detail: "Police collision reports, linked with health data where lawful and appropriate." },
      { id: "violations", label: "Violations & licensing", lane: "sources", detail: "Enforcement outcomes, licensing and vehicle records.", solutions: ["driver-risk-intelligence"] },
      { id: "road", label: "Road & sensor data", lane: "sources", detail: "Traffic volumes, speeds, road features and weather." },
      { id: "hr", label: "Staffing, training & fleet", lane: "sources", detail: "Rosters, certifications, equipment and vehicle availability.", solutions: ["police-operational-readiness"] },
      { id: "quality", label: "Data quality & linkage", lane: "integration", detail: "Cleans, geocodes and links records so the same location, vehicle or driver is recognized across sources." },
      { id: "platform", label: "Road safety & operations data platform", lane: "platform", detail: "A governed store combining safety and operational data on the organization's chosen infrastructure." },
      { id: "risk", label: "Driver & location risk models", lane: "analytics", detail: "Estimates where and for whom the risk of serious crashes is highest, with explanations of the main factors.", solutions: ["driver-risk-intelligence"] },
      { id: "forecast", label: "Demand & readiness forecasting", lane: "analytics", detail: "Forecasts operational demand and compares it with available staff, skills and equipment.", solutions: ["police-operational-readiness"] },
      { id: "prevention", label: "Targeted prevention", lane: "operations", detail: "Education, engineering and enforcement directed at the highest-risk groups and places." },
      { id: "command", label: "Readiness dashboard", lane: "operations", detail: "A single view for commanders of readiness gaps and deployment options." },
      { id: "fairness", label: "Fairness & proportionality checks", lane: "governance", detail: "Reviews risk models for bias and keeps enforcement proportionate and explainable." },
      { id: "evaluate", label: "Outcome evaluation", lane: "governance", detail: "Compares results against baselines so interventions that do not work can be stopped." },
    ],
    flows: [
      { from: "crashes", to: "quality" },
      { from: "violations", to: "quality" },
      { from: "road", to: "quality" },
      { from: "hr", to: "quality" },
      { from: "quality", to: "platform" },
      { from: "platform", to: "risk" },
      { from: "platform", to: "forecast" },
      { from: "risk", to: "prevention" },
      { from: "forecast", to: "command" },
    ],
    steps: [
      {
        title: "Bring the evidence together",
        body: "Crash, enforcement, road and operational data are cleaned, located and linked so patterns become visible.",
        nodes: ["crashes", "violations", "road", "hr", "quality"],
        flows: ["crashes>quality", "violations>quality", "road>quality", "hr>quality"],
      },
      {
        title: "Build a governed foundation",
        body: "Linked data lands in one governed platform with clear ownership, access rules and retention.",
        nodes: ["quality", "platform"],
        flows: ["quality>platform"],
      },
      {
        title: "Understand risk and demand",
        body: "Risk models highlight where serious harm is most likely; forecasting compares expected demand with real capacity.",
        nodes: ["platform", "risk", "forecast"],
        flows: ["platform>risk", "platform>forecast"],
      },
      {
        title: "Act where it matters",
        body: "Prevention resources go to the highest-risk places and groups, and commanders see readiness gaps before they become incidents.",
        nodes: ["risk", "forecast", "prevention", "command"],
        flows: ["risk>prevention", "forecast>command"],
      },
      {
        title: "Check fairness and results",
        body: "Fairness reviews and outcome evaluation run alongside, so targeting stays proportionate and only effective measures continue.",
        nodes: ["fairness", "evaluate"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "UN target: halve road deaths and injuries by 2030",
      publisher: "World Health Organization",
      summary:
        "The United Nations General Assembly has set the target of halving the global number of deaths and injuries from road traffic crashes by 2030 (resolution A/RES/74/299), as reported by WHO.",
      relevance: "Sets a measurable goal that evidence-led targeting of prevention and enforcement can contribute to.",
      solutions: ["driver-risk-intelligence"],
      source: SOURCES.whoRoad,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "Measure",
      timeframe: "0–12 months",
      items: [
        "Link crash, enforcement and road data for one region",
        "Set baselines for serious injuries and response readiness",
        "Agree fairness criteria for any risk model",
      ],
    },
    {
      id: "next",
      label: "Target",
      timeframe: "1–3 years",
      items: [
        "Direct prevention and enforcement using explainable risk insight",
        "Give commanders a single readiness view across units",
        "Evaluate interventions against baselines and refine",
      ],
    },
    {
      id: "later",
      label: "Prevent",
      timeframe: "3–5 years",
      items: [
        "Use connected vehicle and road sensor data where lawful",
        "Plan workforce and fleet investment from forecast demand",
        "Share anonymized safety insight with road and health authorities",
      ],
    },
  ],
};
