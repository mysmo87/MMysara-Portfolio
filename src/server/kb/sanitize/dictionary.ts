import { normalizeText } from "../crypto";
import type { EntityCategory } from "./categories";

/**
 * Confidential entity dictionary entry (decrypted, in memory only).
 * Category "allow" marks public terms that must never be redacted
 * (technology vendors, international bodies, generic phrases).
 */
export interface DictionaryEntry {
  id: string;
  term: string;
  aliases: string[];
  category: EntityCategory | "allow";
  replacement: string;
  active: boolean;
}

/** Public names that are safe to mention (technology vendors, international bodies). */
export const BUILTIN_ALLOW = [
  "Google Cloud", "Microsoft Azure", "Azure", "Microsoft", "Dell Technologies", "Dell", "HPE", "Hewlett Packard Enterprise",
  "Pure Storage", "NVIDIA", "Nutanix", "Linux", "Red Hat", "Red Hat Enterprise Linux", "Red Hat OpenShift", "OpenShift",
  "VMware", "VMware Tanzu", "Tanzu", "Broadcom", "Commvault", "Portworx", "Snowflake", "Informatica", "DataRobot",
  "UnifyApps", "Power BI", "Microsoft Fabric", "Microsoft 365", "INTERPOL", "Europol", "UNODC", "United Nations",
  "European Union", "EU AI Act", "GDPR", "ISO", "NIST", "Apache Kafka", "Kafka", "Kubernetes", "PostgreSQL", "Elasticsearch",
  "OpenSearch", "Neo4j", "Python", "Spark", "Apache Spark", "Tableau", "Esri", "ArcGIS", "Claude", "Anthropic",
  "Gulf Cooperation Council", "GCC", "Middle East", "Asia Pacific", "Europe", "Africa", "India", "Singapore", "Egypt",
];

export interface Matcher {
  entry: DictionaryEntry;
  phrase: string;
  regex: RegExp;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Word-boundary aware, case-insensitive pattern that also tolerates flexible whitespace. */
export function phraseRegex(phrase: string): RegExp {
  const body = phrase.trim().split(/\s+/).map(escapeRe).join("[\\s\\u00a0]+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, "giu");
}

export function buildMatchers(entries: DictionaryEntry[]): Matcher[] {
  const matchers: Matcher[] = [];
  for (const entry of entries) {
    if (!entry.active || entry.category === "allow") continue;
    for (const phrase of [entry.term, ...entry.aliases]) {
      if (phrase.trim().length >= 2) matchers.push({ entry, phrase, regex: phraseRegex(phrase) });
    }
  }
  // Longest phrases first so "Valoria National Police" wins over "Valoria".
  return matchers.sort((a, b) => b.phrase.length - a.phrase.length);
}

export function allowSet(entries: DictionaryEntry[]): Set<string> {
  const set = new Set(BUILTIN_ALLOW.map(normalizeText));
  for (const e of entries) if (e.active && e.category === "allow") [e.term, ...e.aliases].forEach((t) => set.add(normalizeText(t)));
  return set;
}
