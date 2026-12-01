import nlp from "compromise";
import type { EntityCategory } from "./categories";
import type { Matcher } from "./dictionary";

/** A proposed sensitive span within one text unit. */
export interface Candidate {
  start: number;
  end: number;
  text: string;
  category: EntityCategory;
  detector: "dictionary" | "context" | "regex" | "pattern" | "arabic" | "ner" | "learned";
  confidence: number;
  replacement?: string;
}

const push = (out: Candidate[], c: Candidate) => {
  const trimmed = c.text.replace(/[\s.,;:)]+$/u, "");
  const lead = trimmed.length - trimmed.replace(/^[\s(]+/u, "").length;
  const text = trimmed.slice(lead);
  if (text.length < 2) return;
  out.push({ ...c, start: c.start + lead, end: c.start + lead + text.length, text });
};

/* ------------------------------------------------------------------ */
/* Dictionary                                                          */
/* ------------------------------------------------------------------ */
export function dictionaryCandidates(text: string, matchers: Matcher[]): Candidate[] {
  const out: Candidate[] = [];
  for (const m of matchers) {
    m.regex.lastIndex = 0;
    for (const hit of text.matchAll(m.regex)) {
      push(out, {
        start: hit.index,
        end: hit.index + hit[0].length,
        text: hit[0],
        category: m.entry.category as EntityCategory,
        detector: "dictionary",
        confidence: 1,
        replacement: m.entry.replacement,
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Regular expressions                                                 */
/* ------------------------------------------------------------------ */
const REGEX: { category: EntityCategory; re: RegExp; confidence: number; minDigits?: number }[] = [
  { category: "credential", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, confidence: 1 },
  { category: "credential", re: /\b(?:password|passwd|pwd|secret|api[_ -]?key|access[_ -]?key|token|client[_ -]?secret|connection[_ -]?string)\b\s*[:=]\s*["']?[^\s"',;]{4,}/gi, confidence: 0.98 },
  { category: "credential", re: /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{12,}\b|\bgh[pousr]_[A-Za-z0-9]{20,}\b|\bxox[abprs]-[A-Za-z0-9-]{10,}\b|\bAKIA[0-9A-Z]{16}\b|\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, confidence: 0.98 },
  { category: "contact_email", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, confidence: 0.99 },
  { category: "url", re: /\b(?:https?:\/\/|www\.)[^\s<>"'\])]+/gi, confidence: 0.95 },
  { category: "ip_address", re: /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?:\/\d{1,2})?\b/g, confidence: 0.97 },
  { category: "ip_address", re: /\b(?:[A-Fa-f0-9]{1,4}:){4,7}[A-Fa-f0-9]{1,4}\b/g, confidence: 0.9 },
  { category: "hostname", re: /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:local|internal|corp|lan|intra|intranet|ad|private)\b/gi, confidence: 0.92 },
  { category: "hostname", re: /\\\\[A-Za-z0-9._-]+\\[^\s]+/g, confidence: 0.92 },
  { category: "hostname", re: /\b[A-Z]{2,8}(?:-[A-Z0-9]{2,10}){1,4}-?\d{1,4}\b/g, confidence: 0.85 },
  { category: "contact_phone", re: /(?:\+|\b00)\d{1,3}[\s.-]?(?:\(?\d{1,4}\)?[\s.-]?){2,5}\d{2,4}\b/g, confidence: 0.95, minDigits: 8 },
  { category: "contact_phone", re: /\b0\d{1,2}[\s.-]\d{3}[\s.-]?\d{3,4}\b/g, confidence: 0.85, minDigits: 8 },
  { category: "contact_phone", re: /[+]?[٠-٩][٠-٩\s-]{7,}[٠-٩]/g, confidence: 0.9 },
  { category: "contract_reference", re: /\b(?:RFP|RFQ|RFI|ITT|EOI|Tender|Contract|Agreement|LPO|PO|Purchase Order|Ref(?:erence)?)\b\.?[\s#:-]*(?:No\.?|Number)?[\s#:-]*[A-Z0-9][A-Z0-9/_.-]*\d[A-Z0-9/_.-]*/gi, confidence: 0.92 },
  { category: "commercial", re: /(?:\b(?:USD|AED|SAR|QAR|KWD|BHD|OMR|EGP|EUR|GBP|INR|SGD)|US\$|\$|€|£)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:million|billion|thousand|m|bn|k)\b)?/gi, confidence: 0.95 },
  { category: "commercial", re: /\b\d[\d,]*(?:\.\d+)?\s?(?:million|billion|thousand)?\s?(?:USD|AED|SAR|QAR|KWD|EUR|GBP|dirhams?|riyals?|dollars)\b/gi, confidence: 0.95 },
  { category: "commercial", re: /[\d٠-٩][\d٠-٩,.]*\s*(?:مليون\s*)?(?:درهم|ريال|دولار|دينار)/g, confidence: 0.95 },
  { category: "commercial", re: /\b\d{1,3}(?:\.\d+)?\s?%\s+(?:discount|margin|mark-?up|rebate)\b/gi, confidence: 0.9 },
  { category: "identifier", re: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g, confidence: 0.9 },
  { category: "identifier", re: /\b\d[\d,.]*\s*(?:million\s+)?(?=(?:residents|citizens|officers|police stations|stations|personnel|employees|staff|inhabitants|visitors|passengers per (?:day|year))\b)/gi, confidence: 0.6 },
];

export function regexCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  for (const { category, re, confidence, minDigits } of REGEX) {
    re.lastIndex = 0;
    for (const hit of text.matchAll(re)) {
      if (minDigits && (hit[0].match(/\d/g) ?? []).length < minDigits) continue;
      if (category === "hostname" && /^(ISO|IEC|NIST|SP|GDPR|AI|ML|RFP|RFQ|RFI|ITT|EOI|PO|LPO|REF|COVID)-/i.test(hit[0])) continue;
      const replacement = category === "identifier" && /million|\d/.test(hit[0]) && !/^[A-Z]{2}\d{2}/.test(hit[0]) ? "a large number of" : undefined;
      push(out, { start: hit.index, end: hit.index + hit[0].length, text: hit[0], category, detector: "regex", confidence, replacement });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Context rules: "Client: ...", "Prepared for ...", "Project X"        */
/* ------------------------------------------------------------------ */
const ORG_KEYWORDS: Record<string, EntityCategory> = {
  police: "law_enforcement_org", directorate: "government_org", command: "law_enforcement_org", force: "law_enforcement_org",
  guard: "law_enforcement_org", prosecution: "law_enforcement_org", gendarmerie: "law_enforcement_org", constabulary: "law_enforcement_org",
  immigration: "border_authority", customs: "border_authority", residency: "border_authority", border: "border_authority",
  borders: "border_authority", passport: "border_authority", passports: "border_authority", naturalization: "border_authority", foreigners: "border_authority",
  ministry: "government_org", council: "government_org", court: "government_org", courts: "government_org", municipality: "government_org",
  commission: "government_org", authority: "government_org", agency: "government_org", department: "government_org", office: "government_org",
  bank: "financial_org",
  llc: "company", "l.l.c.": "company", ltd: "company", limited: "company", inc: "company", corporation: "company", corp: "company",
  company: "company", systems: "company", technologies: "company", solutions: "company", consulting: "company", consultancy: "company",
  integrators: "company", integrator: "company", group: "company", holdings: "company", partners: "company",
};

export function orgCategory(name: string, context = ""): EntityCategory {
  const words = name.toLowerCase().split(/\s+/);
  const has = (cat: EntityCategory) => words.some((w) => ORG_KEYWORDS[w.replace(/[^a-z.]/g, "")] === cat);
  if (has("law_enforcement_org") || /\bpolice\b/i.test(name)) return "law_enforcement_org";
  if (has("border_authority")) return "border_authority";
  if (has("financial_org")) return "financial_org";
  if (has("company")) return /partner|subcontract|integrator|consortium|teaming/i.test(context) ? "partner_org" : "company";
  if (has("government_org")) return "government_org";
  return "customer_org";
}

const CONTEXT_RULES: { re: RegExp; kind: "org" | "project" | "partner" | "person"; whole?: boolean }[] = [
  { re: /(?:^|\n)\s*(?:client|customer|prepared for|submitted to|beneficiary|end[- ]user|contracting authority|organi[sz]ation|entity)\s*[:\-–]\s*([^\n]{3,90})/gi, kind: "org" },
  { re: /(?:^|\n)\s*(?:project|project name|programme|program|initiative|code ?name)\s*[:\-–]\s*([^\n]{3,80})/gi, kind: "project" },
  { re: /(?:^|\n)\s*(?:implementation partner|delivery partner|partner|subcontractor|system integrator|integrator|consortium partner)\s*[:\-–]\s*([^\n]{3,80})/gi, kind: "partner" },
  { re: /(?:^|\n)\s*(?:prepared by|author|contact|contact person|attention|attn|submitted by|signed|approved by|project manager|account manager|focal point|name)\s*[:\-–]\s*([^\n,]{3,60})/gi, kind: "person" },
  { re: /\b(?:prepared|submitted|developed|produced)\s+(?:for|to)\s+(?:the\s+)?((?:[A-Z][\w&'.-]*)(?:\s+(?:[A-Z][\w&'.-]*|of|and|for|the)){0,7})/g, kind: "org" },
  { re: /\b(?:Project|Programme|Operation)\s+([A-Z][A-Z0-9-]{3,}(?:\s+[A-Z][A-Z0-9-]{2,})?)\b/g, kind: "project", whole: true },
];

export function contextCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  for (const { re, kind, whole } of CONTEXT_RULES) {
    re.lastIndex = 0;
    for (const hit of text.matchAll(re)) {
      const value = (whole ? hit[0] : hit[1]).replace(/\s+$/, "");
      if (!/[\p{L}]/u.test(value)) continue;
      const start = whole ? hit.index : hit.index + hit[0].lastIndexOf(hit[1]);
      const category: EntityCategory =
        kind === "org" ? orgCategory(value) : kind === "project" ? "project_name" : kind === "partner" ? "partner_org" : "person";
      push(out, { start, end: start + value.length, text: value, category, detector: "context", confidence: 0.95 });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Organisation and person patterns (English)                          */
/* ------------------------------------------------------------------ */
const GENERIC = new Set(
  ("the of and for a an general national federal central state public digital data information technology technologies security " +
    "safety smart government operations operation control centre center unit division section management project program programme " +
    "integration analytics intelligence platform architecture solution service services system systems office department authority " +
    "agency directorate ministry command force police council court group team strategic strategy transformation innovation " +
    "governance risk quality support customer client partner partners business enterprise cloud network infrastructure research " +
    "development training planning executive summary proposal technical commercial requirements requirement functional overview " +
    "introduction approach methodology implementation phase scope appendix annex table figure section chapter part key value " +
    "benefits benefit expected deliverables timeline resources team roles responsibilities protection privacy compliance audit " +
    "forensics forensic investigation investigations case cases evidence crime criminal traffic road border borders immigration " +
    "customs passenger passengers flow resource resources judicial justice social child children wellbeing procurement integrity " +
    "knowledge policy advisor crisis emergency disaster flood readiness risk driver drivers ai machine learning model models " +
    // Proposal and operations vocabulary that is capitalised in titles but is not a name.
    "confidence confidential onshore offshore upstream downstream field fields operating operational centre centres hub room rooms " +
    "lake lakehouse warehouse twin dashboard dashboards portal desk lab laboratory studio factory academy excellence competency " +
    "capability capabilities delivery design committee steering board leadership office change users user trainer trainers super " +
    "workstream workstreams layer layers release releases pilot pilots concept proof asset assets integrity production optimisation " +
    "optimization predictive maintenance ingestion visualisation visualization advanced performance indicators indicator kpi " +
    "site sites facility facilities plant plants pipeline pipelines refinery terminal port ports station stations network " +
    "command situational awareness monitoring response operations room centre service desk helpdesk managed support " +
    "assumptions dependencies deliverable milestone milestones acceptance criteria testing test design authority " +
    "duty manager managers team teams lead leads owner owners sponsor sponsors stakeholder stakeholders")
    .split(/\s+/),
);

/** True for capitalised words that are descriptive vocabulary rather than names. */
export function isGenericWord(word: string): boolean {
  const w = word.toLowerCase().replace(/[’']s$/, "");
  return GENERIC.has(w) || (w.endsWith("s") && GENERIC.has(w.slice(0, -1))) || (w.endsWith("es") && GENERIC.has(w.slice(0, -2)));
}

const ORG_KEY_RE = /^(Police|Directorate|Ministry|Authority|Agency|Department|Command|Force|Bureau|Council|Court|Customs|Immigration|Municipality|Commission|Prosecution|Guard|Gendarmerie|Constabulary|Bank|Group|Holdings|LLC|L\.L\.C\.|Ltd|Limited|Inc|Corporation|Corp|Company|Systems|Technologies|Solutions|Consulting|Consultancy|Integrators?|Partners)\.?$/;

interface Token {
  text: string;
  start: number;
  end: number;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  for (const m of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}&'’.-]*/gu)) {
    let word = m[0];
    if (!/^(?:[A-Z]\.){2,}$/.test(word)) word = word.replace(/[.'’-]+$/, "");
    tokens.push({ text: word, start: m.index, end: m.index + word.length });
  }
  return tokens;
}

const isCap = (t: string) => /^[\p{Lu}]/u.test(t);
const isConnector = (t: string) => /^(of|and|de|al|el)$/i.test(t);

export function orgPatternCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  const tokens = tokenize(text);
  for (let i = 0; i < tokens.length; i++) {
    if (!ORG_KEY_RE.test(tokens[i].text) || !isCap(tokens[i].text)) continue;
    let s = i;
    while (s > 0 && i - s < 6) {
      const prev = tokens[s - 1];
      const gapOk = !/[\n,;:()!?]|\.\s/.test(text.slice(prev.end, tokens[s].start));
      if (!gapOk) break;
      if (isCap(prev.text) || (isConnector(prev.text) && s - 2 >= 0 && isCap(tokens[s - 2].text))) s--;
      else break;
    }
    let e = i;
    while (e + 1 < tokens.length && ORG_KEY_RE.test(tokens[e + 1].text) && !/[\n,;:!?]|\.\s/.test(text.slice(tokens[e].end, tokens[e + 1].start))) e++;
    while (e + 2 < tokens.length && /^(of|for)$/i.test(tokens[e + 1].text) && !/[\n,;:!?]|\.\s/.test(text.slice(tokens[e].end, tokens[e + 2].start))) {
      let k = e + 2;
      if (/^the$/i.test(tokens[k].text) && k + 1 < tokens.length) k++;
      if (!isCap(tokens[k].text)) break;
      e = k;
      while (e + 1 < tokens.length && (isCap(tokens[e + 1].text) || (/^and$/i.test(tokens[e + 1].text) && e + 2 < tokens.length && isCap(tokens[e + 2].text))) && e - i < 8 && !/[\n,;:!?]|\.\s/.test(text.slice(tokens[e].end, tokens[e + 1].start))) e++;
    }
    while (s < i && /^(the|of|and|for)$/i.test(tokens[s].text)) s++;
    const span = tokens.slice(s, e + 1);
    const distinctive = span.filter((t) => isCap(t.text) && !GENERIC.has(t.text.toLowerCase()) && !ORG_KEY_RE.test(t.text));
    const ministryOf = /^(Ministry|Department|Directorate|Office)\b/.test(span[0]?.text ?? "") && e > i;
    if (span.length < 2 && !ministryOf) continue;
    if (!distinctive.length && !ministryOf) continue;
    const start = span[0].start;
    const end = span[span.length - 1].end;
    const name = text.slice(start, end);
    const sentence = text.slice(Math.max(0, start - 120), Math.min(text.length, end + 120));
    push(out, {
      start,
      end,
      text: name,
      category: orgCategory(name, sentence),
      detector: "pattern",
      confidence: distinctive.length ? 0.86 : 0.7,
    });
    i = e;
  }
  return out;
}

const TITLE_RE =
  /\b(Mr|Mrs|Ms|Miss|Dr|Eng|Prof|Col|Colonel|Lt|Lieutenant|Maj|Major|Gen|General|Brig|Brigadier|Capt|Captain|Sgt|Sergeant|Inspector|Commissioner|Sheikh|H\.E)\.?\s+((?:[A-Z][a-z'’-]+|[A-Z]\.)(?:\s+(?:[A-Z][a-z'’-]+|bin|bint|Al|al|El|el|Abu))*)/g;

export function personReplacement(title: string): string {
  if (/^(Col|Colonel|Lt|Lieutenant|Maj|Major|Gen|General|Brig|Brigadier|Capt|Captain|Sgt|Sergeant|Inspector)$/i.test(title)) return "a senior officer";
  if (/^Eng$/i.test(title)) return "an engineer";
  if (/^(Dr|Prof)$/i.test(title)) return "a specialist";
  if (/^(Commissioner|Sheikh|H\.E)$/i.test(title)) return "a senior official";
  return "an individual";
}

// "Priya Ramanathan, Director of Operations" (signature blocks, distribution lists).
const NAME_ROLE_RE =
  /\b([A-Z][a-z'’-]+(?:\s+(?:bin|bint|Al|al|El|el|Abu|van|von|de|da))?(?:\s+[A-Z][a-z'’-]+){1,2}),\s+(?:the\s+)?(?:Senior\s+|Chief\s+|Deputy\s+|Assistant\s+|Acting\s+|Executive\s+|Vice\s+)?(Director|Manager|Head|Chief|Officer|Commander|Minister|Secretary|President|VP|Lead|Engineer|Analyst|Consultant|Advisor|Adviser|Specialist|Architect|Coordinator|Superintendent|Commissioner|Inspector|Partner|Principal|Owner|Sponsor|Controller|Supervisor)\b/g;
// "Attention: Priya Ramanathan", "Dear Priya Ramanathan", "Prepared by Jordan Hale"
const ADDRESSEE_RE =
  /\b(?:Attention|Attn|Dear|Addressed to|Contact person|Point of contact|[Pp]repared by|[Ss]ubmitted by|[Rr]eviewed by|[Aa]pproved by|[Aa]uthored by|[Ww]ritten by)\s*[:,]?\s+([A-Z][a-z'’-]+(?:\s+[A-Z][a-z'’-]+){1,2})\b/g;

export function personPatternCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  for (const re of [NAME_ROLE_RE, ADDRESSEE_RE]) {
    re.lastIndex = 0;
    for (const hit of text.matchAll(re)) {
      const name = hit[1];
      const words = name.split(/\s+/);
      if (words.some((w) => GENERIC.has(w.toLowerCase()) || ORG_KEY_RE.test(w))) continue;
      const start = hit.index + hit[0].indexOf(name);
      push(out, { start, end: start + name.length, text: name, category: "person", detector: "pattern", confidence: 0.88, replacement: "an individual" });
    }
  }
  TITLE_RE.lastIndex = 0;
  for (const hit of text.matchAll(TITLE_RE)) {
    const names = hit[2].split(/\s+/);
    if (names.some((n) => GENERIC.has(n.toLowerCase()) || ORG_KEY_RE.test(n))) continue;
    push(out, {
      start: hit.index,
      end: hit.index + hit[0].length,
      text: hit[0],
      category: "person",
      detector: "pattern",
      confidence: 0.93,
      replacement: personReplacement(hit[1]),
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Arabic rules                                                        */
/* ------------------------------------------------------------------ */
const AR_WORD = "[\\u0621-\\u064A\\u0660-\\u0669\\u064B-\\u0652]+";
const AR_STOP = new Set(["في", "على", "من", "إلى", "الى", "عن", "مع", "حول", "خلال", "التي", "الذي", "هذا", "هذه", "تم", "يتم", "و"]);

const AR_ORG: { prefix: string; category: EntityCategory }[] = [
  { prefix: "القيادة العامة لشرطة", category: "law_enforcement_org" },
  { prefix: "شرطة", category: "law_enforcement_org" },
  { prefix: "الإدارة العامة للإقامة", category: "border_authority" },
  { prefix: "الإدارة العامة للجوازات", category: "border_authority" },
  { prefix: "هيئة الهجرة", category: "border_authority" },
  { prefix: "الجمارك", category: "border_authority" },
  { prefix: "جمارك", category: "border_authority" },
  { prefix: "وزارة", category: "government_org" },
  { prefix: "هيئة", category: "government_org" },
  { prefix: "مجلس", category: "government_org" },
  { prefix: "محكمة", category: "government_org" },
  { prefix: "بلدية", category: "government_org" },
  { prefix: "دائرة", category: "government_org" },
  { prefix: "مديرية", category: "government_org" },
  { prefix: "شركة", category: "company" },
  { prefix: "مؤسسة", category: "company" },
  { prefix: "مصرف", category: "financial_org" },
  { prefix: "بنك", category: "financial_org" },
  { prefix: "مشروع", category: "project_name" },
];

const AR_TITLES = "(?:السيد|السيدة|الدكتور|الدكتورة|د\\.|المهندس|المهندسة|م\\.|العقيد|اللواء|العميد|المقدم|الرائد|النقيب|الملازم|الفريق|سعادة|معالي|الشيخ)";

export function arabicCandidates(text: string): Candidate[] {
  if (!/[؀-ۿ]/.test(text)) return [];
  const out: Candidate[] = [];
  for (const { prefix, category } of AR_ORG) {
    const re = new RegExp(`${prefix}((?:\\s+${AR_WORD}){1,4})`, "g");
    for (const hit of text.matchAll(re)) {
      const words = hit[1].trim().split(/\s+/);
      const kept: string[] = [];
      for (const [n, w] of words.entries()) {
        if (AR_STOP.has(w)) break;
        if (n > 0 && !/^(ال|لل|وال|و)/.test(w)) break;
        kept.push(w);
      }
      if (!kept.length) continue;
      const max = category === "project_name" ? 2 : 4;
      const value = `${prefix} ${kept.slice(0, max).join(" ")}`;
      push(out, { start: hit.index, end: hit.index + value.length, text: value, category, detector: "arabic", confidence: 0.85 });
    }
  }
  const titled = new RegExp(`${AR_TITLES}\\s*(${AR_WORD}(?:\\s+${AR_WORD}){0,2})`, "g");
  for (const hit of text.matchAll(titled)) {
    push(out, { start: hit.index, end: hit.index + hit[0].length, text: hit[0], category: "person", detector: "arabic", confidence: 0.9, replacement: "أحد المسؤولين" });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Gulf and wider Middle East places the NER lexicon does not know      */
/* ------------------------------------------------------------------ */
const REGIONAL_PLACES = [
  "Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah", "Al Ain", "Al Dhafra", "Ruwais", "Jebel Ali",
  "Khalifa City", "Musaffah", "Riyadh", "Jeddah", "Dammam", "Khobar", "Al Khobar", "Dhahran", "Jubail", "Yanbu", "Tabuk", "NEOM", "Mecca",
  "Makkah", "Medina", "Madinah", "Abha", "Qassim", "Hail", "Najran", "Jazan", "Doha", "Lusail", "Al Wakrah", "Ras Laffan", "Manama",
  "Muharraq", "Kuwait City", "Muscat", "Salalah", "Sohar", "Duqm", "Amman", "Aqaba", "Cairo", "Alexandria", "Beirut", "Baghdad", "Basra",
  "Erbil", "UAE", "KSA", "United Arab Emirates", "Kingdom of Saudi Arabia", "Saudi Arabia", "Qatar", "Kuwait", "Bahrain", "Oman",
  "Sultanate of Oman", "Jordan", "Iraq", "Lebanon", "Egypt",
];
const REGIONAL_RE = new RegExp(`(?<![\\p{L}])(${REGIONAL_PLACES.sort((a, b) => b.length - a.length).map((p) => p.replace(/\s+/g, "\\s+")).join("|")})(?![\\p{L}])`, "gu");

export function placeCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  REGIONAL_RE.lastIndex = 0;
  for (const hit of text.matchAll(REGIONAL_RE)) {
    // "Jordan Hale" is a person, not the country: a one-word place followed
    // directly by another capitalised name word is left to the person rules.
    const next = /^\s+([A-Z][a-z'’-]+)/.exec(text.slice(hit.index + hit[0].length, hit.index + hit[0].length + 30))?.[1];
    if (!/\s/.test(hit[0]) && next && !GENERIC.has(next.toLowerCase()) && !/^(City|Emirate|Province|Region|Governorate)$/.test(next)) continue;
    push(out, { start: hit.index, end: hit.index + hit[0].length, text: hit[0], category: "location", detector: "pattern", confidence: 0.7 });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Named entity recognition (compromise, local)                         */
/* ------------------------------------------------------------------ */
export function nerCandidates(text: string): Candidate[] {
  if (text.length > 60_000 || !/[A-Za-z]{3}/.test(text)) return [];
  const out: Candidate[] = [];
  const doc = nlp(text);
  const add = (items: { text: string; offset: { start: number; length: number } }[], category: EntityCategory, confidence: number, min = 2) => {
    for (const it of items) {
      const value = it.text.replace(/[.,;:]+$/, "").trim();
      const words = value.split(/\s+/);
      if (words.length < min || !/^[\p{Lu}]/u.test(value)) continue;
      if (words.every((w) => GENERIC.has(w.toLowerCase()))) continue;
      if (category !== "person" && category !== "location" && words.some((w) => !/^[\p{Lu}\p{N}]/u.test(w) && !/^(of|and|for|the|de)$/i.test(w))) continue;
      push(out, { start: it.offset.start, end: it.offset.start + value.length, text: value, category, detector: "ner", confidence });
    }
  };
  add(doc.people().json({ offset: true }), "person", 0.75);
  add(doc.organizations().json({ offset: true }).map((o: { text: string; offset: { start: number; length: number } }) => o), "customer_org", 0.62);
  add(doc.places().json({ offset: true }), "location", 0.55, 1);
  return out.map((c) => (c.category === "customer_org" ? { ...c, category: orgCategory(c.text, text.slice(Math.max(0, c.start - 100), c.end + 100)) } : c));
}
