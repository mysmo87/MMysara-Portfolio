import { newId } from "../crypto";
import { publicReference, type EvidenceType, type KnowledgeType } from "../classify/knowledge";

export interface ApprovedSection {
  id: string;
  ordinal: number;
  kind: string;
  sanitizedPath: string;
  text: string;
  knowledgeTypes: string[];
  solutions: string[];
  domains: string[];
  axes: string[];
  technologies: string[];
  evidenceType: string;
}

export interface Chunk {
  id: string;
  ordinal: number;
  text: string;
  sectionPath: string;
  sectionIds: string[];
  knowledgeTypes: string[];
  solutions: string[];
  domains: string[];
  classification: string[];
  technologyCategories: string[];
  evidenceType: string;
  publicReference: string;
}

const TARGET = 1100;
const MAX = 1600;

function splitLong(text: string): string[] {
  if (text.length <= MAX) return [text];
  const parts: string[] = [];
  let current = "";
  for (const sentence of text.split(/(?<=[.!?؟])\s+|\n(?=- )/)) {
    if ((current + " " + sentence).length > TARGET && current) {
      parts.push(current.trim());
      current = "";
    }
    current += (current ? " " : "") + sentence;
  }
  if (current.trim()) parts.push(current.trim());
  return parts.flatMap((p) => (p.length > MAX * 1.5 ? p.match(new RegExp(`[\\s\\S]{1,${MAX}}`, "g")) ?? [p] : [p]));
}

function splitTable(text: string): string[] {
  if (text.length <= MAX) return [text];
  // The header repeated on every piece: up to and including the first row with
  // columns, so a chart keeps its title and column names ("Chart: ...", "Category | ...").
  const lines = text.split("\n");
  const firstRow = lines.findIndex((l) => l.includes(" | "));
  const headerLines = firstRow >= 0 && firstRow < 3 ? firstRow + 1 : 1;
  const header = lines.slice(0, headerLines).join("\n");
  const rows = lines.slice(headerLines);
  const out: string[] = [];
  let current: string[] = [];
  for (const r of rows) {
    if ((header + "\n" + [...current, r].join("\n")).length > MAX && current.length) {
      out.push([header, ...current].join("\n"));
      current = [];
    }
    current.push(r);
  }
  if (current.length) out.push([header, ...current].join("\n"));
  return out;
}

const union = (lists: string[][]) => [...new Set(lists.flat())];
const mostCommon = (values: string[]) => {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
};

/**
 * Structure-aware chunking: sections are grouped under their heading path,
 * tables stay whole (split by rows only when very large) and long passages
 * are split on sentence boundaries. Each chunk carries its heading
 * breadcrumb so it reads correctly on its own.
 */
export function chunkSections(sections: ApprovedSection[]): Chunk[] {
  const chunks: Chunk[] = [];
  let group: ApprovedSection[] = [];

  const emit = (members: ApprovedSection[], text: string) => {
    const types = union(members.map((m) => m.knowledgeTypes));
    const solutions = union(members.map((m) => m.solutions));
    const domains = union(members.map((m) => m.domains));
    chunks.push({
      id: newId(),
      ordinal: chunks.length,
      text,
      sectionPath: members[0].sanitizedPath,
      sectionIds: members.map((m) => m.id),
      knowledgeTypes: types,
      solutions,
      domains,
      classification: union(members.map((m) => m.axes)),
      technologyCategories: union(members.map((m) => m.technologies)),
      evidenceType: (mostCommon(members.map((m) => m.evidenceType)) ?? "proposed_capability") as EvidenceType,
      publicReference: publicReference(solutions, domains, types as KnowledgeType[]),
    });
  };

  const flush = () => {
    if (!group.length) return;
    const text = group.map((g) => g.text).join("\n\n");
    for (const part of splitLong(text)) emit(group, part);
    group = [];
  };

  for (const s of [...sections].sort((a, b) => a.ordinal - b.ordinal)) {
    if (!s.text.trim()) continue;
    if (s.kind === "table") {
      flush();
      for (const part of splitTable(s.text)) emit([s], part);
      continue;
    }
    if (group.length && (group[0].sanitizedPath !== s.sanitizedPath || group.reduce((n, g) => n + g.text.length, 0) + s.text.length > TARGET)) flush();
    group.push(s);
  }
  flush();
  return chunks;
}

/** Text that is embedded and keyword-indexed for a chunk. */
export const embeddingText = (c: Pick<Chunk, "publicReference" | "sectionPath" | "text">) =>
  [c.publicReference, c.sectionPath, c.text].filter(Boolean).join("\n");
