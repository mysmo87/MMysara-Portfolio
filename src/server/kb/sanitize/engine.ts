import { normalizeText } from "../crypto";
import { CATEGORIES, defaultReplacement, localizedReplacement, type EntityCategory } from "./categories";
import {
  arabicCandidates,
  contextCandidates,
  dictionaryCandidates,
  nerCandidates,
  isGenericWord,
  orgPatternCandidates,
  personPatternCandidates,
  placeCandidates,
  regexCandidates,
  type Candidate,
} from "./detectors";
import { allowSet, buildMatchers, phraseRegex, type DictionaryEntry } from "./dictionary";

/**
 * Confidentiality detection and sanitization. Pure functions (no database,
 * no network): everything here runs locally on the server.
 */

export type UnitLocation = "section" | "heading" | "filename" | "metadata" | "auxiliary";

export interface TextUnit {
  id: string;
  location: UnitLocation;
  /** e.g. metadata key or auxiliary kind */
  label?: string;
  text: string;
}

export type DetectionStatus = "auto_applied" | "needs_decision" | "accepted" | "rejected";

export interface Detection {
  unitId: string;
  location: UnitLocation;
  label?: string;
  category: EntityCategory;
  detector: Candidate["detector"];
  original: string;
  start: number;
  end: number;
  replacement: string;
  confidence: number;
  status: DetectionStatus;
}

const PRIORITY: Record<Candidate["detector"], number> = {
  dictionary: 100,
  context: 90,
  learned: 85,
  regex: 80,
  pattern: 70,
  arabic: 70,
  ner: 50,
};

/** Structural patterns (emails, links, keys, addresses) must stay whole. */
const STRUCTURAL: EntityCategory[] = ["credential", "contact_email", "url", "ip_address", "hostname"];
const priorityOf = (c: Candidate) => (c.detector === "regex" && STRUCTURAL.includes(c.category) ? 95 : PRIORITY[c.detector]);

const AUTO_THRESHOLD = 0.8;

export const COMMON_ACRONYMS = new Set(
  ("API PNR GDPR KPI ERP GIS OCR NLP SLA SOP RFP RFQ RFI ITT EOI BOQ LLC LTD INC USD AED SAR EUR GBP PDF DOCX PPTX XLSX CSV " +
    "SQL ETL AWS GCP IOT CCTV ANPR LPR CAD RMS HR IT AI ML LLM RAG GPU CPU SSD NAS SAN VPN DNS LAN WAN SOC SIEM IAM SSO MFA " +
    "UAT POC MVP CEO CTO CIO CISO PMO FAQ DRAFT FINAL TECH TEAM OSINT HUMINT SIGINT GEOINT CSAM AML KYC CDR IMSI NDA SOW ICT").split(" "),
);
const LEARNABLE: EntityCategory[] = [
  "law_enforcement_org", "border_authority", "government_org", "customer_org", "partner_org", "company",
  "financial_org", "employer", "person", "project_name",
];

function candidatesFor(text: string, matchers: ReturnType<typeof buildMatchers>): Candidate[] {
  return [
    ...dictionaryCandidates(text, matchers),
    ...contextCandidates(text),
    ...regexCandidates(text),
    ...orgPatternCandidates(text),
    ...personPatternCandidates(text),
    ...placeCandidates(text),
    ...arabicCandidates(text),
    ...nerCandidates(text),
  ];
}

const ORGISH = new Set<EntityCategory>(["law_enforcement_org", "border_authority", "government_org", "customer_org", "partner_org", "company", "financial_org", "employer", "client_reference"]);
const sameKind = (a: EntityCategory, b: EntityCategory) => a === b || (ORGISH.has(a) && ORGISH.has(b));

/**
 * Keeps the strongest candidate where spans overlap. A candidate that fully
 * contains a stronger one of the same kind wins, so "Colonel Daniel Okafor"
 * is replaced as a whole rather than leaving the title behind.
 */
function resolveOverlaps(cands: Candidate[]): Candidate[] {
  const ranked = [...cands].sort(
    (a, b) => priorityOf(b) - priorityOf(a) || b.end - b.start - (a.end - a.start) || b.confidence - a.confidence,
  );
  let kept: Candidate[] = [];
  for (const c of ranked) {
    const overlapping = kept.filter((k) => c.start < k.end && k.start < c.end);
    if (!overlapping.length) {
      kept.push(c);
      continue;
    }
    const containsAll = overlapping.every((k) => c.start <= k.start && c.end >= k.end && sameKind(c.category, k.category) && !STRUCTURAL.includes(k.category));
    if (containsAll && c.end - c.start > Math.max(...overlapping.map((k) => k.end - k.start))) {
      const strongest = overlapping.reduce((x, y) => (priorityOf(y) > priorityOf(x) ? y : x));
      const replacement = c.category === "person" && c.replacement ? c.replacement : strongest.replacement ?? c.replacement;
      kept = kept.filter((k) => !overlapping.includes(k));
      kept.push({ ...c, category: c.category === "person" ? c.category : strongest.category, confidence: Math.max(c.confidence, strongest.confidence), replacement });
    }
  }
  return kept.sort((a, b) => a.start - b.start);
}

function isAllowed(text: string, allow: Set<string>): boolean {
  const n = normalizeText(text);
  if (!n || allow.has(n)) return true;
  for (const a of allow) if (a.length > 3 && (n === a || (n.includes(a) && n.length <= a.length + 2))) return true;
  return false;
}

/** Parenthesised acronym right after an entity: "Valoria National Police (VNP)". */
function acronymAfter(text: string, end: number): string | null {
  const m = /^\s*\(([A-Z][A-Z0-9&]{1,9})\)/.exec(text.slice(end, end + 16));
  return m ? m[1] : null;
}

/** Distinctive single words of an entity name, e.g. "Valoria". */
function distinctiveTokens(name: string): string[] {
  return name
    .split(/\s+/)
    .filter((w) => /^[\p{Lu}][\p{L}'’-]{3,}$/u.test(w))
    .filter((w) => !/^(City|Port|Harbor|Harbour|North|South|East|West|New|Saint|Project|Programme|Program|Operation|Initiative|Proposal|Technical|National|General|Federal|Central|Police|Ministry|Authority|Agency|Department|Directorate|Command|Force|Systems|Technologies|Solutions|Consulting|Integration|Services|Group|Holdings|Limited|Company|Corporation|Office|Council|Court|Customs|Immigration|Interior|Justice|Security|Public|Affairs|Residency|Foreigners|Border|Smart|Digital|Strategic)$/.test(w));
}

/**
 * Lower-case words a text uses as ordinary vocabulary. Email addresses,
 * links and host names are ignored: "samuel.reyes@example" does not make
 * "Reyes" an ordinary word.
 */
export function lowercaseVocabulary(text: string, into = new Set<string>()): Set<string> {
  const prose = text
    .replace(/\S+@\S+/g, " ")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, " ")
    .replace(/\b[\w-]+(?:\.[\w-]+)+\b/g, " ");
  for (const w of prose.match(/\b[a-z][a-z'’-]{2,}\b/g) ?? []) into.add(w);
  return into;
}

export interface DetectOptions {
  dictionary: DictionaryEntry[];
}

/** Detects sensitive entities across every unit of one document. */
export function detectDocument(units: TextUnit[], options: DetectOptions): Detection[] {
  const matchers = buildMatchers(options.dictionary);
  const allow = allowSet(options.dictionary);

  // Words the document itself uses in lower case are vocabulary, not names
  // ("Data" in a company name, "Field Operating Centre" as a facility type).
  const lowercaseWords = new Set<string>();
  for (const u of units) lowercaseVocabulary(u.text, lowercaseWords);
  const isProperOnly = (w: string) => !lowercaseWords.has(w.toLowerCase());
  const descriptive = (phrase: string) =>
    phrase
      .split(/\s+/)
      .map((w) => w.replace(/[’']s$/, "").replace(/[^\p{L}\p{N}-]/gu, ""))
      .filter((w) => w && !/^(of|and|for|the|de|in|on|at)$/i.test(w))
      .every((w) => isGenericWord(w) || lowercaseWords.has(w.toLowerCase()) || /^\d+$/.test(w));

  // Pass 1: independent detection per unit. Statistical (NER) guesses made
  // only of descriptive words are dropped; rule and dictionary matches stay.
  const perUnit = new Map<string, Candidate[]>();
  for (const u of units) {
    const cands = candidatesFor(u.text, matchers).filter(
      (c) => (c.detector === "dictionary" || !isAllowed(c.text, allow)) && !(c.detector === "ner" && descriptive(c.text)),
    );
    perUnit.set(u.id, cands);
  }

  // Pass 2: learn confident entities (incl. from filename, metadata, headers)
  // and find every other occurrence in the document. A single word only
  // counts as a distinctive name fragment if it never appears in lower case.
  const learned = new Map<string, { category: EntityCategory; replacement: string; confidence: number; caseSensitive?: boolean; source?: number }>();
  for (const u of units) {
    for (const c of perUnit.get(u.id) ?? []) {
      if (!LEARNABLE.includes(c.category) || c.confidence < AUTO_THRESHOLD) continue;
      const replacement = c.replacement ?? defaultReplacement(c.category);
      const value = c.category === "person" ? c.text.replace(/^(?:Mr|Mrs|Ms|Miss|Dr|Eng|Prof|Col|Colonel|Lt|Lieutenant|Maj|Major|Gen|General|Brig|Brigadier|Capt|Captain|Sgt|Sergeant|Inspector|Commissioner|Sheikh|H\.E)\.?\s+/, "") : c.text;
      const learn = (phrase: string) => {
        const existing = learned.get(phrase);
        if (!existing || (existing.source ?? 0) < c.confidence) learned.set(phrase, { category: c.category, replacement, confidence: 0.9, source: c.confidence });
      };
      if (value.length >= 3 && !isAllowed(value, allow)) learn(value);
      const acronym = acronymAfter(u.text, c.end);
      if (acronym && !isAllowed(acronym, allow)) learn(acronym);
      if (c.category !== "person") {
        // "Project BLUE HARBOR" is also written as "BLUE HARBOR" (chart labels, diagram nodes).
        const bare = c.category === "project_name" ? value.replace(/^(?:Project|Programme|Program|Operation|Initiative)\s+/i, "") : value;
        if (bare !== value && bare.length >= 3 && !isAllowed(bare, allow) && !learned.has(bare)) {
          learned.set(bare, { category: "project_name", replacement, confidence: 0.9, caseSensitive: true });
        }
        for (const token of distinctiveTokens(c.text)) {
          if (isProperOnly(token) && !isAllowed(token, allow) && !learned.has(token)) {
            learned.set(
              token,
              c.category === "project_name"
                ? { category: "project_name", replacement, confidence: 0.9, caseSensitive: true }
                : { category: "client_reference", replacement: defaultReplacement("client_reference"), confidence: 0.7, caseSensitive: true },
            );
          }
        }
      } else {
        const surname = value.split(/\s+/).pop();
        if (surname && surname.length >= 4 && isProperOnly(surname) && !learned.has(surname)) {
          learned.set(surname, { category: "person", replacement: "an individual", confidence: 0.7, caseSensitive: true });
        }
      }
    }
  }
  // Acronyms in the filename or metadata that recur in the text usually
  // identify the client (e.g. "PMIA"), unless they are common technical terms.
  for (const u of units.filter((x) => x.location === "filename" || x.location === "metadata")) {
    for (const acronym of u.text.match(/\b[A-Z]{3,6}\b/g) ?? []) {
      if (COMMON_ACRONYMS.has(acronym) || learned.has(acronym) || isAllowed(acronym, allow)) continue;
      const recurs = units.some((x) => x.location !== "filename" && x.location !== "metadata" && new RegExp(`\\b${acronym}\\b`).test(x.text));
      if (recurs) learned.set(acronym, { category: "client_reference", replacement: defaultReplacement("client_reference"), confidence: 0.75, caseSensitive: true });
    }
  }

  for (const u of units) {
    const cands = perUnit.get(u.id)!;
    for (const [phrase, info] of learned) {
      const re = info.caseSensitive ? new RegExp(phraseRegex(phrase).source, "gu") : phraseRegex(phrase);
      for (const hit of u.text.matchAll(re)) {
        cands.push({
          start: hit.index,
          end: hit.index + hit[0].length,
          text: hit[0],
          category: info.category,
          detector: "learned",
          confidence: info.confidence,
          replacement: info.replacement,
        });
      }
    }
  }

  // Pass 3: resolve overlaps and decide status.
  const detections: Detection[] = [];
  for (const u of units) {
    for (const c of resolveOverlaps(perUnit.get(u.id)!)) {
      detections.push({
        unitId: u.id,
        location: u.location,
        label: u.label,
        category: c.category,
        detector: c.detector,
        original: c.text,
        start: c.start,
        end: c.end,
        replacement: localizedReplacement(c.category, c.text, c.replacement),
        confidence: Math.round(c.confidence * 100) / 100,
        status: c.confidence >= AUTO_THRESHOLD ? "auto_applied" : "needs_decision",
      });
    }
  }
  return detections;
}

export interface Segment {
  text: string;
  replaced?: { index: number; category: EntityCategory; status: DetectionStatus };
}

/**
 * Applies detections to a unit's text. Detections that need a decision are
 * redacted by default (safe default); only rejected ones keep the original.
 * Handles "the" + "a ..." replacements and sentence-start capitalisation.
 */
export function applyDetections(text: string, detections: Pick<Detection, "start" | "end" | "replacement" | "category" | "status">[]): { text: string; segments: Segment[] } {
  const active = detections
    .map((d, index) => ({ ...d, index }))
    .filter((d) => d.status !== "rejected")
    .sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const d of active) {
    if (d.start < cursor) continue;
    let before = text.slice(cursor, d.start);
    let replacement = d.replacement;
    const previous = segments[segments.length - 1];
    if (/^\s*\($/.test(before) && text[d.end] === ")" && previous?.replaced && previous.text.toLowerCase() === replacement.toLowerCase()) {
      cursor = d.end + 1;
      continue;
    }
    if (/^(a|an)\s/i.test(replacement) && /\b(the|The)\s+$/.test(before)) {
      before = before.replace(/\b(the|The)\s+$/, "");
    }
    const raw = segments.map((s) => s.text).join("") + before;
    const preceding = raw.trimEnd();
    if (!preceding || /[.!?:•\-]$/.test(preceding) || /\n\s*$/.test(raw)) replacement = replacement.charAt(0).toUpperCase() + replacement.slice(1);
    if (before) segments.push({ text: before });
    segments.push({ text: replacement, replaced: { index: d.index, category: d.category, status: d.status } });
    cursor = d.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return { text: segments.map((s) => s.text).join(""), segments };
}

/**
 * Residual check: confidential phrases that still appear after sanitization
 * (for example after a manual edit). Returns the offending phrases.
 */
export function residualPhrases(sanitized: string, protectedPhrases: string[]): string[] {
  const found: string[] = [];
  for (const p of protectedPhrases) {
    if (p.trim().length < 3) continue;
    phraseRegex(p).lastIndex = 0;
    if (phraseRegex(p).test(sanitized)) found.push(p);
  }
  return [...new Set(found)];
}

/** Whether a category's originals are fingerprinted for output protection. */
export const isProtected = (c: EntityCategory) => CATEGORIES[c].protect;

/* ------------------------------------------------------------------ */
/* Section-level risk flags                                            */
/* ------------------------------------------------------------------ */
const OPERATIONAL = /\b(informants?|confidential sources?|covert|undercover|surveillance targets?|wiretap|interception warrant|call ?signs?|radio frequenc(?:y|ies)|patrol routes?|raid plans?|safe ?houses?|tactical plans?|rules of engagement|escalation codes?|vip movements?|duress codes?)\b|مخبر|سري للغاية|خطة تكتيكية|مسارات الدوريات/i;
const COMMERCIAL = /\b(pricing|price schedule|commercial proposal|payment terms|payment schedule|bill of quantities|boq|rate card|man-?days?|unit price|total price|licen[cs]e fees?|discount)\b|الأسعار|عرض مالي|شروط الدفع/i;
const CONFIDENTIAL_MARK = /\b(strictly confidential|confidential|internal use only|proprietary|commercial in confidence|not for distribution)\b|سري|خاص/i;

export interface SectionRisk {
  risk: "none" | "medium" | "high";
  notes: string[];
}

export function assessSection(text: string, detections: Detection[]): SectionRisk {
  const notes: string[] = [];
  let risk: SectionRisk["risk"] = "none";
  if (OPERATIONAL.test(text)) {
    risk = "high";
    notes.push("May describe sensitive operational procedures. Review carefully, and reject or rewrite if in doubt.");
  }
  const money = detections.filter((d) => d.category === "commercial").length;
  if (COMMERCIAL.test(text) || money >= 2) {
    risk = "high";
    notes.push("Contains commercial or pricing content, which is normally rejected.");
  }
  if (detections.some((d) => d.category === "credential")) {
    risk = "high";
    notes.push("A credential or key was found and redacted. Confirm nothing else in this section is sensitive.");
  }
  if (risk === "none" && detections.some((d) => d.status === "needs_decision")) {
    risk = "medium";
    notes.push("Some detections need a decision.");
  }
  return { risk, notes };
}

export const isMarkedConfidential = (text: string) => CONFIDENTIAL_MARK.test(text);
