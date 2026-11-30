import type { DeliveryRegion } from "./types";

/**
 * Global Delivery Network: POTENTIAL implementation and delivery coverage.
 *
 * Rules for this file (see CONTENT_GOVERNANCE.md):
 * - no implementation company names, expert names or partner contact details
 * - no office locations
 * - no implied guarantee of resource availability
 * - no presentation of potential relationships as confirmed partnerships
 *
 * `countries` uses ISO 3166-1 numeric codes and only controls map shading.
 */
export const deliveryRegions: DeliveryRegion[] = [
  {
    id: "gcc",
    name: "Gulf Cooperation Council",
    shortName: "GCC",
    summary:
      "Advisory leadership and engagement coordination close to public sector organizations across the Gulf.",
    capabilities: [
      "Strategy, solution design and implementation oversight",
      "Engagement in Arabic and English",
      "Alignment with national data residency and sovereign cloud expectations",
      "On-site workshops, assessments and executive briefings",
    ],
    countries: ["682", "784", "634", "414", "048", "512"],
    label: { x: 640, y: 142 },
    status: "draft",
  },
  {
    id: "egypt-africa",
    name: "Egypt & Africa",
    shortName: "Egypt & Africa",
    summary:
      "Potential access to Arabic- and English-speaking engineering and analytics capacity, with time zones close to the Gulf.",
    capabilities: [
      "Data engineering, analytics and application development",
      "Nearshore support for programs in the Gulf",
      "Arabic language data and content expertise",
      "Scalable delivery models, subject to engagement needs",
    ],
    countries: [
      "818", "012", "024", "072", "108", "120", "132", "140", "148", "174",
      "178", "180", "204", "226", "231", "232", "262", "266", "270", "288",
      "324", "384", "404", "426", "430", "434", "450", "454", "466", "478",
      "480", "504", "508", "516", "562", "566", "624", "646", "686", "694",
      "706", "710", "716", "728", "729", "732", "748", "768", "788", "800",
      "834", "854", "894",
    ],
    label: { x: 556, y: 196 },
    status: "draft",
  },
  {
    id: "india",
    name: "India",
    shortName: "India",
    summary:
      "Potential access to large-scale engineering, data platform and quality engineering capacity.",
    capabilities: [
      "Data platform and integration engineering",
      "Application development and quality engineering",
      "Managed services and extended-hours support models",
      "Scalable delivery for multi-phase programs",
    ],
    countries: ["356"],
    label: { x: 717, y: 148 },
    status: "draft",
  },
  {
    id: "apac",
    name: "Singapore & Asia Pacific",
    shortName: "Singapore & APAC",
    summary:
      "Potential access to regional technology and AI expertise, and to digital government practice across Asia Pacific.",
    capabilities: [
      "AI and advanced analytics expertise",
      "Digital government and smart nation practices",
      "Coverage across Asia Pacific time zones",
      "Research and innovation collaboration",
    ],
    countries: [
      "702", "458", "360", "764", "704", "608", "116", "418", "104", "096",
      "626", "392", "410", "036", "554", "598",
    ],
    label: { x: 820, y: 214 },
    status: "draft",
  },
  {
    id: "europe",
    name: "Europe",
    shortName: "Europe",
    summary:
      "Potential access to specialized open-source intelligence capabilities and European expertise in data protection and AI governance.",
    capabilities: [
      "Specialized OSINT methods, tooling and training",
      "Data protection and AI governance expertise aligned with frameworks such as the GDPR and the EU AI Act",
      "Research-led analytical methods",
      "Independent review and assurance perspectives",
    ],
    countries: [
      "040", "056", "100", "191", "196", "203", "208", "233", "246", "250",
      "276", "300", "348", "372", "380", "428", "440", "442", "470", "528",
      "616", "620", "642", "703", "705", "724", "752", "826", "578", "756",
      "352", "008", "070", "499", "807", "688",
    ],
    label: { x: 528, y: 70 },
    bounds: { minX: 420, maxX: 650, maxY: 125 },
    status: "draft",
  },
];

export const deliveryNetworkNote =
  "Indicative coverage only. Engagements are coordinated through Mohamed Mysara. No company, office location, named expert or guaranteed resource availability is implied.";
