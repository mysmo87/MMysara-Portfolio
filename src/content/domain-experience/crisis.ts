import { SOURCES } from "./sources";
import type { DomainExperience } from "./types";

export const crisis: DomainExperience = {
  id: "crisis",
  status: "draft",
  photo: {
    src: "/images/domains/crisis.jpg",
    alt: "The eye of a hurricane seen from the International Space Station",
    credit: { author: "Alexander Gerst, NASA", license: "Public domain", licenseUrl: "https://commons.wikimedia.org/wiki/File:Staring_Down_Hurricane_Florence.jpg", page: "https://commons.wikimedia.org/wiki/File:Staring_Down_Hurricane_Florence.jpg" },
  },
  headline: "Earlier warning, coordinated response.",
  overview:
    "Floods, storms and other hazards are becoming more frequent and more costly. Combining forecasts, sensors and maps with operational data helps authorities warn earlier, position resources before an event and coordinate response across agencies.",
  figures: [
    { value: "US$4.3 trillion", label: "reported economic losses from weather, climate and water-related disasters, 1970–2021", source: SOURCES.wmoAtlas },
    { value: "2 million", label: "deaths from those disasters over the same period, 90% of them in developing countries", source: SOURCES.wmoAtlas },
    { value: "Half", label: "of countries worldwide report having adequate multi-hazard early warning systems", source: SOURCES.unEarlyWarnings },
  ],
  challenges: [
    {
      title: "Warnings arrive late",
      body: "Forecasts exist, but turning them into local, actionable warnings takes too long.",
    },
    {
      title: "Impact is hard to picture",
      body: "Responders need to know which roads, hospitals and communities will be affected, not only where rain will fall.",
    },
    {
      title: "Agencies work from different pictures",
      body: "Civil defense, police, health and utilities often coordinate with separate maps and data.",
    },
    {
      title: "Lessons are lost",
      body: "After-action insight rarely feeds back into plans before the next event.",
    },
  ],
  architecture: {
    title: "From forecast to coordinated action",
    summary:
      "An illustrative, vendor-neutral flow showing how forecasts, sensors and maps become impact-based warnings and a common operating picture.",
    nodes: [
      { id: "forecasts", label: "Weather & hydrological forecasts", lane: "sources", detail: "National meteorological and hydrological forecasts and warnings.", solutions: ["disaster-crisis-intelligence"] },
      { id: "sensors", label: "Sensors & gauges", lane: "sources", detail: "River gauges, rainfall sensors and other monitoring networks." },
      { id: "satellite", label: "Satellite & mapping", lane: "sources", detail: "Satellite imagery and rapid mapping products during events." },
      { id: "assets", label: "Infrastructure & population data", lane: "sources", detail: "Roads, hospitals, utilities and where people live." },
      { id: "fuse", label: "Data fusion & geospatial integration", lane: "integration", detail: "Brings forecasts, sensors, maps and assets into one geographic frame." },
      { id: "platform", label: "Crisis intelligence platform", lane: "platform", detail: "A resilient platform designed to remain available during the events it supports." },
      { id: "impact", label: "Impact forecasting", lane: "analytics", detail: "Estimates likely impacts on people, roads and critical services.", solutions: ["disaster-crisis-intelligence"] },
      { id: "scenarios", label: "Scenario simulation", lane: "analytics", detail: "Tests evacuation, deployment and resource options before decisions." },
      { id: "warnings", label: "Impact-based warnings", lane: "operations", detail: "Local warnings that say what is likely to happen and what to do." },
      { id: "cop", label: "Common operating picture", lane: "operations", detail: "A shared view for all agencies during preparation and response." },
      { id: "continuity", label: "Resilience & continuity", lane: "governance", detail: "Backup, failover and offline procedures so the platform keeps working when it is needed most." },
      { id: "learn", label: "After-action learning", lane: "governance", detail: "Reviews that feed lessons back into plans and models." },
    ],
    flows: [
      { from: "forecasts", to: "fuse" },
      { from: "sensors", to: "fuse" },
      { from: "satellite", to: "fuse" },
      { from: "assets", to: "fuse" },
      { from: "fuse", to: "platform" },
      { from: "platform", to: "impact" },
      { from: "platform", to: "scenarios" },
      { from: "impact", to: "warnings" },
      { from: "impact", to: "cop" },
      { from: "scenarios", to: "cop" },
    ],
    steps: [
      {
        title: "Sense the hazard",
        body: "Forecasts, gauges, satellite imagery and infrastructure data are combined in one geographic frame.",
        nodes: ["forecasts", "sensors", "satellite", "assets", "fuse"],
        flows: ["forecasts>fuse", "sensors>fuse", "satellite>fuse", "assets>fuse"],
      },
      {
        title: "Stay available",
        body: "Fused data lands on a resilient platform built to keep working during the event.",
        nodes: ["fuse", "platform", "continuity"],
        flows: ["fuse>platform"],
      },
      {
        title: "Picture the impact",
        body: "Impact forecasting estimates who and what will be affected; simulation tests response options.",
        nodes: ["platform", "impact", "scenarios"],
        flows: ["platform>impact", "platform>scenarios"],
      },
      {
        title: "Warn and coordinate",
        body: "Impact-based warnings reach the public, and every agency works from the same operating picture.",
        nodes: ["impact", "scenarios", "warnings", "cop"],
        flows: ["impact>warnings", "impact>cop", "scenarios>cop"],
      },
      {
        title: "Learn for next time",
        body: "After-action reviews feed lessons back into plans, thresholds and models.",
        nodes: ["learn", "continuity"],
        flows: [],
      },
    ],
  },
  examples: [
    {
      title: "Early Warnings for All",
      publisher: "United Nations",
      summary:
        "A UN initiative to ensure that everyone on Earth is protected from hazardous weather, water or climate events through early warning systems by the end of 2027.",
      relevance: "Sets the global ambition that impact-based warning and coordination capabilities contribute to.",
      solutions: ["disaster-crisis-intelligence"],
      source: SOURCES.unEarlyWarnings,
    },
    {
      title: "Copernicus Emergency Management Service",
      publisher: "European Commission (Copernicus)",
      summary:
        "The European Union's Copernicus Emergency Management Service provides on-demand mapping and monitoring for floods, wildfires and droughts.",
      relevance: "An example of satellite-based mapping feeding emergency response.",
      solutions: ["disaster-crisis-intelligence"],
      source: SOURCES.copernicusEms,
    },
  ],
  outlook: [
    {
      id: "now",
      label: "Warn",
      timeframe: "0–12 months",
      items: [
        "Fuse forecasts, gauges and asset data for one high-risk area",
        "Agree impact thresholds with response agencies",
        "Test platform resilience under event conditions",
      ],
    },
    {
      id: "next",
      label: "Coordinate",
      timeframe: "1–3 years",
      items: [
        "Issue impact-based warnings routinely",
        "Give all agencies a common operating picture",
        "Use simulation to pre-position resources",
      ],
    },
    {
      id: "later",
      label: "Adapt",
      timeframe: "3–5 years",
      items: [
        "Feed after-action learning into plans automatically",
        "Extend coverage to more hazards and regions",
        "Link warnings to recovery and resilience investment",
      ],
    },
  ],
};
