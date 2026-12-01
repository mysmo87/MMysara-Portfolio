import { fingerprint, normalizeText } from "../crypto";
import { regexCandidates } from "../sanitize/detectors";

/**
 * Second confidentiality layer: every generated answer is inspected before
 * it is shown. It does not rely on the system prompt. Checks:
 *  - keyed fingerprints of confidential phrases (customer, partner, people,
 *    project names, filenames) without holding the plaintext;
 *  - sensitive patterns (emails, phones, links, addresses, keys, prices,
 *    contract references, filenames);
 *  - long verbatim passages from retrieved chunks (reconstruction).
 * Then regenerates once, redacts, or withholds.
 */

export type FindingKind = "confidential_phrase" | "contact" | "link" | "network" | "credential" | "commercial" | "reference" | "filename" | "verbatim";

export interface Finding {
  kind: FindingKind;
  start?: number;
  end?: number;
  severe: boolean;
}

export interface GuardContext {
  fingerprints: Set<string>;
  sources: string[];
}

export interface GuardResult {
  status: "clean" | "regenerated" | "redacted" | "withheld";
  text: string;
  findings: Finding[];
}

export const WITHHELD_MESSAGE =
  "I can't share that response because it may include confidential information. I can explain the approach, architecture or governance in general terms instead.";

const VERBATIM_WORDS = 40;

function phraseFindings(text: string, fingerprints: Set<string>): Finding[] {
  if (!fingerprints.size) return [];
  const tokens = [...text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  const findings: Finding[] = [];
  for (let i = 0; i < tokens.length; i++) {
    for (let n = Math.min(7, tokens.length - i); n >= 1; n--) {
      const start = tokens[i].start;
      const end = tokens[i + n - 1].end;
      const phrase = text.slice(start, end);
      if (fingerprints.has(fingerprint(phrase))) {
        findings.push({ kind: "confidential_phrase", start, end, severe: true });
        i += n - 1;
        break;
      }
    }
  }
  return findings;
}

function patternFindings(text: string): Finding[] {
  const map: Record<string, FindingKind> = {
    contact_email: "contact",
    contact_phone: "contact",
    url: "link",
    ip_address: "network",
    hostname: "network",
    credential: "credential",
    commercial: "commercial",
    contract_reference: "reference",
  };
  const out: Finding[] = regexCandidates(text)
    .filter((c) => map[c.category])
    .map((c) => ({ kind: map[c.category], start: c.start, end: c.end, severe: c.category === "credential" }));
  for (const m of text.matchAll(/[\p{L}\p{N}_ .()-]{1,80}\.(?:pdf|docx?|pptx?|xlsx?|txt|md|csv)\b/giu)) {
    const start = m.index + (m[0].length - m[0].trimStart().length);
    out.push({ kind: "filename", start, end: m.index + m[0].length, severe: true });
  }
  return out;
}

function longestSharedRun(a: string, b: string): number {
  const x = normalizeText(a).split(" ");
  const y = normalizeText(b).split(" ");
  if (!x.length || !y.length) return 0;
  const index = new Map<string, number[]>();
  y.forEach((w, j) => index.set(w, [...(index.get(w) ?? []), j]));
  let best = 0;
  let prev = new Map<number, number>();
  for (let i = 0; i < x.length; i++) {
    const cur = new Map<number, number>();
    for (const j of index.get(x[i]) ?? []) {
      const len = (prev.get(j - 1) ?? 0) + 1;
      cur.set(j, len);
      if (len > best) best = len;
    }
    prev = cur;
  }
  return best;
}

export function inspect(text: string, ctx: GuardContext): Finding[] {
  const findings = [...phraseFindings(text, ctx.fingerprints), ...patternFindings(text)];
  if (ctx.sources.some((s) => longestSharedRun(text, s) >= VERBATIM_WORDS)) findings.push({ kind: "verbatim", severe: true });
  return findings;
}

function redact(text: string, findings: Finding[]): string {
  const spans = findings.filter((f) => f.start !== undefined).sort((a, b) => b.start! - a.start!);
  let out = text;
  let lastStart = Infinity;
  for (const f of spans) {
    if (f.end! > lastStart) continue;
    out = `${out.slice(0, f.start)}[withheld]${out.slice(f.end)}`;
    lastStart = f.start!;
  }
  return out;
}

/** Inspects an answer; regenerates once, then redacts or withholds. */
export async function protect(answer: string, ctx: GuardContext, regenerate?: () => Promise<string | null>): Promise<GuardResult> {
  let text = answer;
  let findings = inspect(text, ctx);
  if (!findings.length) return { status: "clean", text, findings };

  let regenerated = false;
  if (regenerate && findings.some((f) => f.severe)) {
    const second = await regenerate();
    if (second) {
      const secondFindings = inspect(second, ctx);
      regenerated = true;
      text = second;
      findings = secondFindings;
      if (!findings.length) return { status: "regenerated", text, findings: secondFindings };
    }
  }

  const redactable = findings.every((f) => f.start !== undefined && f.kind !== "credential");
  if (redactable && findings.length <= 6) {
    const redacted = redact(text, findings);
    if (!inspect(redacted, ctx).length) return { status: "redacted", text: redacted, findings };
  }
  return { status: "withheld", text: WITHHELD_MESSAGE, findings: regenerated ? findings : findings };
}
