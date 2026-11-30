import type { NewsCategory, NewsSource } from "./types";

/**
 * Intelligence News sources (RSS / Atom).
 *
 * Headlines are fetched on the server, never generated. Before a public
 * launch, confirm for every enabled source that:
 *   1. the feed URL is current and official, and
 *   2. the publisher's terms allow showing headlines with links back.
 *
 * Sources marked "Not yet verified" could not be reached from the build
 * environment and must be checked. Disabled sources are candidates whose
 * official feed URL has not been confirmed.
 */
export const newsSources: NewsSource[] = [
  {
    id: "un-news-crime",
    publisher: "UN News",
    url: "https://news.un.org/feed/subscribe/en/news/topic/law-and-crime-prevention/feed/rss.xml",
    category: "Law Enforcement",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and UN News terms of use.",
  },
  {
    id: "the-record",
    publisher: "The Record",
    url: "https://therecord.media/feed/",
    category: "Cybercrime",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "bleepingcomputer",
    publisher: "BleepingComputer",
    url: "https://www.bleepingcomputer.com/feed/",
    category: "Cybercrime",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "krebs",
    publisher: "Krebs on Security",
    url: "https://krebsonsecurity.com/feed/",
    category: "Financial Crime",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "forensic-focus",
    publisher: "Forensic Focus",
    url: "https://www.forensicfocus.com/feed/",
    category: "Digital Forensics",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "mit-tech-review-ai",
    publisher: "MIT Technology Review",
    url: "https://www.technologyreview.com/topic/artificial-intelligence/feed",
    category: "Artificial Intelligence",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "hstoday",
    publisher: "Homeland Security Today",
    url: "https://www.hstoday.us/feed/",
    category: "Public Safety",
    enabled: true,
    permissionNote: "Not yet verified. Confirm feed URL and reuse terms.",
  },
  {
    id: "reliefweb",
    publisher: "ReliefWeb",
    url: "https://reliefweb.int/updates/rss.xml",
    category: "Emergency Management",
    enabled: true,
    keywords: ["flood", "storm", "cyclone", "earthquake", "emergency", "disaster", "preparedness", "response"],
    permissionNote: "Not yet verified. Confirm feed URL and ReliefWeb terms of use.",
  },
  {
    id: "govtech",
    publisher: "Government Technology",
    url: "https://www.govtech.com/rss",
    category: "Government Technology",
    enabled: true,
    permissionNote: "Not yet verified. Confirm the correct section feed and reuse terms.",
  },
  // Candidates: enable once the official feed URL and terms are confirmed.
  {
    id: "europol",
    publisher: "Europol",
    url: "",
    category: "Law Enforcement",
    enabled: false,
    permissionNote: "Official feed URL not confirmed. Check europol.europa.eu newsroom.",
  },
  {
    id: "interpol",
    publisher: "INTERPOL",
    url: "",
    category: "Criminal Intelligence",
    enabled: false,
    permissionNote: "No public RSS feed confirmed. Check interpol.int news pages.",
  },
  {
    id: "unodc",
    publisher: "UNODC",
    url: "",
    category: "Criminal Intelligence",
    enabled: false,
    permissionNote: "Official feed URL not confirmed. Check unodc.org press releases.",
  },
];

/**
 * Headline-based category refinement. A headline that clearly matches one of
 * these patterns is shown under that category instead of the source default.
 * Order matters: the first match wins.
 */
export const categoryRules: { category: NewsCategory; pattern: RegExp }[] = [
  { category: "Financial Crime", pattern: /\b(launder\w*|fraud\w*|scam\w*|bribe\w*|corruption|sanction\w*|embezzl\w*)\b/i },
  { category: "Border Security", pattern: /\b(border\w*|migrant\w*|smuggl\w*|customs|immigration|visa\w*|trafficking)\b/i },
  { category: "Digital Forensics", pattern: /\b(forensic\w*|e-?discovery)\b/i },
  { category: "Emergency Management", pattern: /\b(flood\w*|earthquake\w*|cyclone\w*|hurricane\w*|wildfire\w*|disaster\w*)\b/i },
  { category: "Cybercrime", pattern: /\b(ransomware|malware|hack\w*|breach\w*|phishing|botnet\w*)\b/i },
  { category: "Artificial Intelligence", pattern: /\b(AI|artificial intelligence|machine learning|LLM\w*|generative)\b/ },
];

export const newsSettings = {
  /** Headlines older than this are dropped. */
  maxAgeDays: 14,
  maxItemsPerSource: 5,
  maxItems: 36,
  fetchTimeoutMs: 8000,
  /** Generic client name sent to publishers. Contains no personal details. */
  userAgent: "IntelligenceNewsTicker/1.0 (+RSS reader)",
};
