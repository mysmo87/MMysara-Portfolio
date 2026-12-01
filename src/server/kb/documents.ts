import { createHash } from "node:crypto";
import { brand } from "@/content/brand";
import { solutions } from "@/content/solutions";
import { audit, type Actor } from "./audit";
import { AXES, classify, EVIDENCE_TYPES, KNOWLEDGE_TYPES } from "./classify/knowledge";
import { kbConfig } from "./config";
import { decryptJson, decryptText, encryptJson, encryptText, fingerprint, newId } from "./crypto";
import { indexDb, indexEmbeddingStatus, privateDb } from "./db";
import { activeDictionary, createDictionaryEntry } from "./dictionary-store";
import { extract } from "./ingest/extract";
import type { Block } from "./ingest/types";
import { validateUpload } from "./ingest/validate";
import { enqueue, registerJobHandler } from "./jobs";
import { chunkSections, type ApprovedSection } from "./rag/chunk";
import {
  deleteDocumentChunks,
  deleteDocumentFingerprints,
  getIndexMeta,
  isEverydayWord,
  replaceAllFingerprints,
  replaceDocumentFingerprints,
  setChunkStatus,
  setIndexMeta,
  writeChunks,
  type FingerprintEntry,
} from "./rag/index-store";
import { CATEGORIES, type EntityCategory } from "./sanitize/categories";
import { regexCandidates } from "./sanitize/detectors";
import { BUILTIN_ALLOW, phraseRegex } from "./sanitize/dictionary";
import {
  applyDetections,
  assessSection,
  detectDocument,
  isMarkedConfidential,
  isProtected,
  lowercaseVocabulary,
  residualPhrases,
  type Detection,
  type DetectionStatus,
  type Segment,
  type TextUnit,
} from "./sanitize/engine";
import { aiReviewSections } from "./sanitize/ai-assist";
import { deleteOriginal, readOriginal, storeOriginal } from "./storage";

export const DOCUMENT_CATEGORIES = {
  proposal: "Proposal",
  technical_submission: "Technical submission",
  solution_architecture: "Solution architecture",
  implementation_methodology: "Implementation methodology",
  advisory: "Advisory document",
  other: "Other",
} as const;
export type DocumentCategory = keyof typeof DOCUMENT_CATEGORIES;

export const STATUS_LABELS = {
  uploaded: "Uploaded",
  processing: "Processing",
  sanitization_required: "Sanitization Required",
  pending_review: "Pending Review",
  approved: "Approved",
  indexed: "Indexed",
  published: "Published",
  archived: "Archived",
  rejected: "Rejected",
  failed: "Failed",
} as const;
export type DocumentStatus = keyof typeof STATUS_LABELS;

export class KbError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

interface DocRow {
  id: string;
  family_id: string;
  version: number;
  status: DocumentStatus;
  category: DocumentCategory;
  original_name_enc: string;
  mime: string;
  size_bytes: number;
  sha256: string;
  storage_key: string | null;
  public_label: string;
  uploaded_by: string | null;
  created_at: Date;
  updated_at: Date;
  processed_at: Date | null;
  approved_at: Date | null;
  approved_by: string | null;
  published_at: Date | null;
  error: string | null;
  flags: string[];
  metadata_enc: string | null;
  sanitized_metadata: Record<string, string>;
  ocr_used: boolean;
  originals_purged_at: Date | null;
  summary: Record<string, unknown>;
}

interface SectionRow {
  id: string;
  document_id: string;
  ordinal: number;
  kind: string;
  path_enc: string | null;
  sanitized_path: string;
  original_enc: string | null;
  sanitized_text: string;
  edited: boolean;
  decision: "pending" | "approved" | "rejected";
  knowledge_types: string[];
  solutions: string[];
  domains: string[];
  axes: string[];
  technologies: string[];
  evidence_type: string;
  risk: string;
  review_notes: string[];
}

interface DetectionRow {
  id: string;
  document_id: string;
  section_id: string | null;
  location: string;
  category: EntityCategory;
  detector: string;
  original_enc: string;
  fingerprint: string;
  replacement: string;
  confidence: number;
  status: DetectionStatus;
  start_offset: number | null;
  end_offset: number | null;
}

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  txt: "text/plain",
  md: "text/markdown",
};

async function getDoc(id: string): Promise<DocRow> {
  const [row] = await (await privateDb()).query<DocRow>("SELECT * FROM documents WHERE id = $1", [id]);
  if (!row) throw new KbError("Document not found.", 404);
  return row;
}

async function setStatus(id: string, status: DocumentStatus, extra: Record<string, unknown> = {}) {
  const keys = Object.keys(extra);
  const sets = ["status = $2", "updated_at = now()", ...keys.map((k, i) => `${k} = $${i + 3}`)];
  await (await privateDb()).query(`UPDATE documents SET ${sets.join(", ")} WHERE id = $1`, [id, status, ...keys.map((k) => extra[k])]);
}

/* ------------------------------------------------------------------ */
/* Upload                                                              */
/* ------------------------------------------------------------------ */
export interface UploadResult {
  filename: string;
  ok: boolean;
  id?: string;
  errors: string[];
  warnings: string[];
}

export async function uploadDocument(
  file: { name: string; data: Buffer },
  options: { category: DocumentCategory; replacesDocumentId?: string | null },
  actor: Actor,
): Promise<UploadResult> {
  const name = file.name.replace(/[\u0000-\u001f]/g, "").slice(0, 255) || "document";
  const validation = await validateUpload(name, file.data);
  if (!validation.ok || !validation.kind) {
    await audit(actor, "document.upload_rejected", { type: "document" }, { reasons: validation.errors });
    return { filename: name, ok: false, errors: validation.errors, warnings: validation.warnings };
  }
  const db = await privateDb();
  const sha256 = createHash("sha256").update(file.data).digest("hex");
  const [dup] = await db.query<{ id: string }>("SELECT id FROM documents WHERE sha256 = $1", [sha256]);
  if (dup) return { filename: name, ok: false, errors: ["This file has already been uploaded."], warnings: [] };

  let familyId = newId();
  let version = 1;
  if (options.replacesDocumentId) {
    const previous = await getDoc(options.replacesDocumentId);
    familyId = previous.family_id;
    const [{ v }] = await db.query<{ v: number }>("SELECT max(version)::int AS v FROM documents WHERE family_id = $1", [familyId]);
    version = (v ?? 0) + 1;
  }
  const id = newId();
  await storeOriginal(id, file.data);
  await db.query(
    `INSERT INTO documents (id, family_id, version, status, category, original_name_enc, mime, size_bytes, sha256, storage_key, uploaded_by, flags)
     VALUES ($1,$2,$3,'uploaded',$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, familyId, version, options.category, encryptText(name), MIME[validation.kind], file.data.length, sha256, id, actor.email, JSON.stringify(validation.warnings)],
  );
  await audit(actor, "document.upload", { type: "document", id }, { version, category: options.category });
  await enqueue("process", id);
  return { filename: name, ok: true, id, errors: [], warnings: validation.warnings };
}

/* ------------------------------------------------------------------ */
/* Processing: extraction, detection, sanitization, classification      */
/* ------------------------------------------------------------------ */
interface DraftSection {
  kind: string;
  path: string[];
  text: string;
}

const MERGE_LIMIT = 900;

/** Groups extracted blocks into reviewable knowledge sections. */
function buildSections(blocks: Block[]): DraftSection[] {
  const out: DraftSection[] = [];
  for (const b of blocks) {
    if (b.kind === "heading") continue;
    const path = b.path;
    const last = out[out.length - 1];
    const mergeable = (b.kind === "paragraph" || b.kind === "list") && last && (last.kind === "paragraph" || last.kind === "list");
    if (mergeable && last.path.join("\u0001") === path.join("\u0001") && last.text.length + b.text.length < MERGE_LIMIT) {
      last.text += `\n\n${b.text}`;
      last.kind = "paragraph";
    } else {
      out.push({ kind: b.kind, path, text: b.text });
    }
  }
  return out;
}

/** Replaces confidential phrases in short strings (headings, metadata) by phrase match. */
function sanitizeShort(text: string, detections: { original: string; replacement: string; category: EntityCategory; status: DetectionStatus }[]): string {
  const spans: { start: number; end: number; replacement: string; category: EntityCategory; status: DetectionStatus }[] = [];
  const phrases = [...new Map(detections.filter((d) => d.status !== "rejected").map((d) => [d.original, d])).values()].sort((a, b) => b.original.length - a.original.length);
  for (const d of phrases) {
    for (const m of text.matchAll(phraseRegex(d.original))) {
      const start = m.index;
      const end = start + m[0].length;
      if (spans.some((s) => start < s.end && s.start < end)) continue;
      spans.push({ start, end, replacement: d.replacement, category: d.category, status: d.status });
    }
  }
  return applyDetections(text, spans).text;
}

function publicLabel(category: DocumentCategory, sanitizedTitle: string | undefined, solutionSlugs: string[]): string {
  if (sanitizedTitle && sanitizedTitle.length <= 90 && !/\[|removed|organization|individual/i.test(sanitizedTitle)) return sanitizedTitle;
  const sol = solutions.find((s) => s.slug === solutionSlugs[0]);
  return `${DOCUMENT_CATEGORIES[category]} · ${sol?.name ?? "Intelligence Modernization"}`;
}

export async function processDocument(id: string): Promise<void> {
  const doc = await getDoc(id);
  if (!doc.storage_key) throw new KbError("The original file is no longer available.");
  await setStatus(id, "processing", { error: null });
  try {
    const data = await readOriginal(doc.storage_key);
    const filename = decryptText(doc.original_name_enc);
    const validation = await validateUpload(filename, data);
    if (!validation.ok || !validation.kind) throw new KbError(validation.errors.join(" "));
    const extracted = await extract(validation.kind, data);

    const drafts = buildSections(extracted.blocks);
    const totalChars = drafts.reduce((n, d) => n + d.text.length, 0);
    if (!drafts.length) throw new KbError("No text could be extracted from this document.");
    if (totalChars > kbConfig().limits.maxExtractedChars) throw new KbError("The extracted text is too large to process.");

    const headings = [...new Set(drafts.flatMap((d) => d.path))];
    const units: TextUnit[] = [
      ...drafts.map((d, i) => ({ id: `s:${i}`, location: "section" as const, text: d.text })),
      ...headings.map((h, i) => ({ id: `h:${i}`, location: "heading" as const, text: h })),
      { id: "filename", location: "filename", label: "filename", text: filename.replace(/[_.-]+/g, " ") },
      ...Object.entries(extracted.metadata).map(([k, v]) => ({ id: `m:${k}`, location: "metadata" as const, label: k, text: v })),
      // Headers and footers repeat in every document section: scan each distinct text once.
      ...[...new Map(extracted.auxiliary.map((a) => [`${a.kind}\u0000${a.text.trim()}`, a])).values()].map((a, i) => ({
        id: `a:${i}`,
        location: "auxiliary" as const,
        label: a.kind,
        text: a.text,
      })),
    ];
    const detections = detectDocument(units, { dictionary: await activeDictionary() });
    const byUnit = (uid: string) => detections.filter((d) => d.unitId === uid);

    const sections = drafts.map((d, i) => {
      const own = byUnit(`s:${i}`);
      const sanitizedText = applyDetections(d.text, own).text;
      const sanitizedPath = d.path.map((h) => sanitizeShort(h, detections)).join(" > ");
      const risk = assessSection(d.text, own);
      const cls = classify(sanitizedText, sanitizedPath.split(" > "));
      return { id: newId(), draft: d, own, sanitizedText, sanitizedPath, risk, cls };
    });

    const sanitizedMetadata = Object.fromEntries(Object.entries(extracted.metadata).map(([k, v]) => [k, sanitizeShort(v, detections)]));
    const allText = drafts.map((d) => d.text).join("\n");
    const flags = [...doc.flags, ...extracted.warnings];
    if (isMarkedConfidential(allText) || isMarkedConfidential(extracted.auxiliary.map((a) => a.text).join(" "))) {
      flags.push("The document is marked confidential or proprietary. Confirm you are authorized to use it before approval.");
    }
    if (extracted.auxiliary.some((a) => a.kind === "header-footer")) flags.push("Headers and footers were scanned for identifying information.");
    if (extracted.auxiliary.some((a) => a.kind === "tracked-change")) flags.push("Tracked deletions were found and scanned; they are not included as content.");
    if (extracted.auxiliary.some((a) => a.kind === "comment")) flags.push("Review comments were found and scanned; they are not included as content.");
    if (extracted.ocrUsed) flags.push("OCR was used for scanned pages. Check the extracted text carefully.");

    const solutionCounts = new Map<string, number>();
    sections.forEach((s) => s.cls.solutions.forEach((x) => solutionCounts.set(x, (solutionCounts.get(x) ?? 0) + 1)));
    const topSolutions = [...solutionCounts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const cleanTitle = extracted.metadata.title && sanitizedMetadata.title === extracted.metadata.title ? sanitizedMetadata.title : undefined;
    const label = publicLabel(doc.category, cleanTitle, topSolutions);
    const needsDecision = detections.some((d) => d.status === "needs_decision");
    const categoryCounts: Record<string, number> = {};
    detections.forEach((d) => (categoryCounts[d.category] = (categoryCounts[d.category] ?? 0) + 1));

    const db = await privateDb();
    await db.transaction(async (tx) => {
      await tx.query("DELETE FROM detections WHERE document_id = $1", [id]);
      await tx.query("DELETE FROM sections WHERE document_id = $1", [id]);
      for (const [i, s] of sections.entries()) {
        await tx.query(
          `INSERT INTO sections (id, document_id, ordinal, kind, path_enc, sanitized_path, original_enc, sanitized_text, knowledge_types,
             solutions, domains, axes, technologies, evidence_type, risk, review_notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
          [s.id, id, i, s.draft.kind, encryptJson(s.draft.path), s.sanitizedPath, encryptText(s.draft.text), s.sanitizedText, s.cls.knowledgeTypes,
            s.cls.solutions, s.cls.domains, s.cls.axes, s.cls.technologies, s.cls.evidenceType, s.risk.risk, JSON.stringify(s.risk.notes)],
        );
      }
      for (const d of detections) {
        const sectionIndex = d.unitId.startsWith("s:") ? Number(d.unitId.slice(2)) : -1;
        await tx.query(
          `INSERT INTO detections (id, document_id, section_id, location, category, detector, original_enc, fingerprint, replacement, confidence, status, start_offset, end_offset)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [newId(), id, sectionIndex >= 0 ? sections[sectionIndex].id : null, d.label ? `${d.location}:${d.label}` : d.location, d.category, d.detector,
            encryptText(d.original), fingerprint(d.original), d.replacement, d.confidence, d.status,
            sectionIndex >= 0 ? d.start : null, sectionIndex >= 0 ? d.end : null],
        );
      }
      await tx.query(
        `UPDATE documents SET status = $2, processed_at = now(), updated_at = now(), flags = $3, metadata_enc = $4, sanitized_metadata = $5,
           ocr_used = $6, public_label = $7, summary = $8, error = NULL WHERE id = $1`,
        [id, needsDecision ? "sanitization_required" : "pending_review", JSON.stringify([...new Set(flags)]), encryptJson(extracted.metadata),
          JSON.stringify(sanitizedMetadata), extracted.ocrUsed, label,
          JSON.stringify({ sections: sections.length, characters: totalChars, detections: detections.length, categories: categoryCounts, solutions: topSolutions.slice(0, 5) })],
      );
    });
    await refreshDocumentFingerprints(id, filename);

    // Optional AI-assisted review of the already-sanitized text (best effort).
    const aiNotes = await aiReviewSections(sections.map((s, i) => ({ index: i, text: s.sanitizedText }))).catch(() => new Map<number, string[]>());
    for (const [i, extra] of aiNotes) {
      const s = sections[i];
      if (!s) continue;
      await db.query("UPDATE sections SET review_notes = $2, risk = CASE WHEN risk = 'none' THEN 'medium' ELSE risk END WHERE id = $1", [s.id, JSON.stringify([...s.risk.notes, ...extra])]);
    }
  } catch (err) {
    await setStatus(id, "failed", { error: (err as Error).message.slice(0, 500) });
    throw err;
  }
}

/** Fingerprints every confidential original of a document for output protection. */
/** Values matched whole by the guard's own patterns: never split into words. */
const STRUCTURAL_CATEGORIES = new Set<EntityCategory>(["contact_email", "contact_phone", "url", "ip_address", "hostname", "credential", "contract_reference"]);

/**
 * Fingerprints that let the output guard recognise this document's
 * confidential phrases in an answer. Only phrases a reviewer has not kept;
 * single-word guesses still awaiting a decision are left out (they are
 * redacted in the document itself), and single words are protected on their
 * own only when the document never uses them in lower case.
 */
async function documentFingerprintEntries(id: string, filename?: string): Promise<FingerprintEntry[]> {
  const db = await privateDb();
  const rows = await db.query<DetectionRow>("SELECT * FROM detections WHERE document_id = $1 AND status <> 'rejected'", [id]);
  const doc = await getDoc(id);
  const name = filename ?? decryptText(doc.original_name_enc);
  const sections = await db.query<{ original_enc: string | null; sanitized_text: string }>(
    "SELECT original_enc, sanitized_text FROM sections WHERE document_id = $1",
    [id],
  );
  const lowercase = new Set<string>();
  for (const s of sections) lowercaseVocabulary(s.original_enc ? decryptText(s.original_enc) : s.sanitized_text, lowercase);
  const allowed = await guardAllowedWords();
  // Used in ordinary prose in this document: vocabulary, not part of a name.
  const isVocabulary = (token: string) => lowercase.has(token.toLowerCase());
  // Single words protected on their own must also not be on the allow-list.
  const isDistinctive = (token: string) => !isVocabulary(token) && !allowed.has(token.toLowerCase());
  const entries: FingerprintEntry[] = [];
  for (const r of rows) {
    if (!isProtected(r.category)) continue;
    const phrase = decryptText(r.original_enc);
    const words = phrase.trim().split(/\s+/);
    const acronym = /^[A-Z][A-Z0-9&]{1,9}$/.test(phrase.trim());
    // Single-word statistical guesses awaiting a decision are noisy; words
    // learned from the document itself (never in lower case there) are kept.
    if (r.status === "needs_decision" && words.length < 2 && !acronym && r.detector !== "learned") continue;
    // Safety net for older detections: a phrase made only of vocabulary is not a name.
    if (r.detector !== "dictionary" && !acronym && words.every((w) => isEverydayWord(w.replace(/[^\p{L}]/gu, "")) || isVocabulary(w))) continue;
    if (allowed.has(phrase.trim().toLowerCase())) continue;
    entries.push({ phrase, kind: "detection", documentId: id, tokens: !STRUCTURAL_CATEGORIES.has(r.category), isDistinctive, person: r.category === "person" });
  }
  entries.push({ phrase: name.replace(/\.[a-z0-9]+$/i, "").replace(/[_.-]+/g, " "), kind: "filename", documentId: id, isDistinctive });
  return entries;
}

/**
 * Words and terms the guard never protects on their own: the allow-list
 * (built-in and administrator terms) and the site owner's own name, which
 * the advisor must always be able to say.
 */
async function guardAllowedWords(): Promise<Set<string>> {
  const terms = [
    ...BUILTIN_ALLOW,
    ...(await activeDictionary()).filter((e) => e.category === "allow").flatMap((e) => [e.term, ...e.aliases]),
    brand.name,
  ];
  const set = new Set<string>();
  for (const t of terms) {
    set.add(t.toLowerCase());
    for (const w of t.toLowerCase().split(/\s+/)) if (w.length >= 3) set.add(w);
  }
  return set;
}

async function refreshDocumentFingerprints(id: string, filename?: string) {
  await replaceDocumentFingerprints(id, await documentFingerprintEntries(id, filename));
}

/** Version of the fingerprint rules; a change triggers one rebuild at start-up. */
const FINGERPRINT_RULES = "3";

/** Rebuilds every fingerprint from the private store (all documents and the dictionary). */
export async function rebuildAllFingerprints(): Promise<number> {
  const db = await privateDb();
  const docs = await db.query<{ id: string }>("SELECT id FROM documents");
  const entries: FingerprintEntry[] = [];
  for (const d of docs) entries.push(...(await documentFingerprintEntries(d.id)));
  const dictionary = (await activeDictionary()).filter((e) => e.category !== "allow").flatMap((e) => [e.term, ...e.aliases]);
  entries.push(...dictionary.map((phrase) => ({ phrase, kind: "dictionary", documentId: null })));
  await replaceAllFingerprints(entries);
  await setIndexMeta("fingerprint_rules", FINGERPRINT_RULES);
  return docs.length;
}

/** Called at start-up: rebuilds fingerprints once after the rules change. */
export async function ensureFingerprintsCurrent(): Promise<boolean> {
  if ((await getIndexMeta("fingerprint_rules")) === FINGERPRINT_RULES) return false;
  const n = await rebuildAllFingerprints();
  console.info(`[kb] Rebuilt output-protection fingerprints for ${n} document(s).`);
  return true;
}

/** Recomputes sanitized text, headings and metadata after decisions change. */
async function resanitizeDocument(id: string) {
  const db = await privateDb();
  const doc = await getDoc(id);
  const detRows = await db.query<DetectionRow>("SELECT * FROM detections WHERE document_id = $1", [id]);
  const dets = detRows.map((r) => ({ ...r, original: decryptText(r.original_enc) }));
  const sections = await db.query<SectionRow>("SELECT * FROM sections WHERE document_id = $1", [id]);
  for (const s of sections) {
    if (!s.original_enc) continue;
    const own = dets
      .filter((d) => d.section_id === s.id && d.start_offset !== null)
      .map((d) => ({ start: d.start_offset!, end: d.end_offset!, replacement: d.replacement, category: d.category, status: d.status }));
    const path = s.path_enc ? decryptJson<string[]>(s.path_enc) : [];
    const sanitizedPath = path.map((h) => sanitizeShort(h, dets)).join(" > ");
    const sanitizedText = s.edited ? s.sanitized_text : applyDetections(decryptText(s.original_enc), own).text;
    await db.query("UPDATE sections SET sanitized_text = $2, sanitized_path = $3 WHERE id = $1", [s.id, sanitizedText, sanitizedPath]);
  }
  if (doc.metadata_enc) {
    const meta = decryptJson<Record<string, string>>(doc.metadata_enc);
    const sanitized = Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, sanitizeShort(v, dets)]));
    await db.query("UPDATE documents SET sanitized_metadata = $2, updated_at = now() WHERE id = $1", [id, JSON.stringify(sanitized)]);
  }
  if (doc.status === "sanitization_required" && !dets.some((d) => d.status === "needs_decision")) {
    await setStatus(id, "pending_review");
  }
  await refreshDocumentFingerprints(id);
}

/* ------------------------------------------------------------------ */
/* Review                                                              */
/* ------------------------------------------------------------------ */
const EDITABLE: DocumentStatus[] = ["sanitization_required", "pending_review"];

function assertEditable(doc: DocRow) {
  if (!EDITABLE.includes(doc.status)) {
    throw new KbError(`This document is ${STATUS_LABELS[doc.status]}. Reopen the review to make changes.`, 409);
  }
}

export interface DecisionOptions {
  /** Apply to every occurrence of the same text in this document. */
  applyToAll?: boolean;
  /** Keep the text and add it to the allow-list for future documents. */
  alwaysAllow?: boolean;
}

export async function decideDetection(
  detectionId: string,
  decision: "accepted" | "rejected",
  replacement: string | undefined,
  actor: Actor,
  options: DecisionOptions = {},
): Promise<{ updated: number }> {
  const db = await privateDb();
  const [det] = await db.query<DetectionRow>("SELECT * FROM detections WHERE id = $1", [detectionId]);
  if (!det) throw new KbError("Detection not found.", 404);
  assertEditable(await getDoc(det.document_id));
  if (options.alwaysAllow) {
    if (decision !== "rejected") throw new KbError("Only a kept term can be added to the allow-list.");
    if (det.detector === "dictionary") throw new KbError("This term is in the confidential dictionary. Change or remove it there first.", 409);
  }
  const newReplacement = replacement?.replace(/\s+/g, " ").trim().slice(0, 120) || det.replacement;
  const sameText = options.applyToAll || options.alwaysAllow
    ? await db.query<DetectionRow>("SELECT * FROM detections WHERE document_id = $1 AND fingerprint = $2", [det.document_id, det.fingerprint])
    : [det];
  // Keeping a term never overrides an explicit confidential dictionary match elsewhere.
  const targets = decision === "rejected" ? sameText.filter((t) => t.id === det.id || t.detector !== "dictionary") : sameText;
  const ids = targets.map((t) => t.id);
  await db.query(
    `UPDATE detections SET status = $2, replacement = CASE WHEN $3::text IS NULL THEN replacement ELSE $3::text END, decided_by = $4, decided_at = now()
      WHERE id = ANY($1::text[])`,
    [ids, decision, replacement ? newReplacement : null, actor.email],
  );
  if (options.alwaysAllow) {
    const term = decryptText(det.original_enc);
    const known = (await activeDictionary()).some((e) => e.category === "allow" && [e.term, ...e.aliases].some((t) => t.toLowerCase() === term.toLowerCase()));
    if (!known) await createDictionaryEntry({ term, category: "allow", notes: "Added from document review: never redact." }, actor);
  }
  await resanitizeDocument(det.document_id);
  await audit(actor, `detection.${decision}`, { type: "detection", id: detectionId }, {
    document: det.document_id,
    category: det.category,
    occurrences: ids.length,
    alwaysAllow: Boolean(options.alwaysAllow),
  });
  return { updated: ids.length };
}

/** Accepts every suggested redaction still awaiting a decision in a document. */
export async function redactRemaining(documentId: string, actor: Actor): Promise<{ updated: number }> {
  const db = await privateDb();
  assertEditable(await getDoc(documentId));
  const rows = await db.query<{ id: string }>(
    "UPDATE detections SET status = 'accepted', decided_by = $2, decided_at = now() WHERE document_id = $1 AND status = 'needs_decision' RETURNING id",
    [documentId, actor.email],
  );
  await resanitizeDocument(documentId);
  await audit(actor, "detection.redact_remaining", { type: "document", id: documentId }, { occurrences: rows.length });
  return { updated: rows.length };
}

/** Phrases that must never appear in approved text for this document. */
async function protectedPhrases(documentId: string): Promise<string[]> {
  const db = await privateDb();
  const rows = await db.query<{ original_enc: string; category: EntityCategory }>(
    "SELECT original_enc, category FROM detections WHERE document_id = $1 AND status <> 'rejected'",
    [documentId],
  );
  const dict = (await activeDictionary()).filter((e) => e.category !== "allow").flatMap((e) => [e.term, ...e.aliases]);
  return [...rows.filter((r) => isProtected(r.category)).map((r) => decryptText(r.original_enc)), ...dict];
}

function structuralLeaks(text: string): string[] {
  return [...new Set(regexCandidates(text).filter((c) => ["credential", "contact_email", "contact_phone", "url", "ip_address", "hostname"].includes(c.category)).map((c) => CATEGORIES[c.category].label))];
}

export interface SectionPatch {
  sanitizedText?: string;
  decision?: "pending" | "approved" | "rejected";
  knowledgeTypes?: string[];
  solutions?: string[];
  axes?: string[];
  evidenceType?: string;
}

export async function updateSection(sectionId: string, patch: SectionPatch, actor: Actor) {
  const db = await privateDb();
  const [section] = await db.query<SectionRow>("SELECT * FROM sections WHERE id = $1", [sectionId]);
  if (!section) throw new KbError("Section not found.", 404);
  const doc = await getDoc(section.document_id);
  assertEditable(doc);

  if (patch.sanitizedText !== undefined) {
    const text = patch.sanitizedText.replace(/\r\n?/g, "\n").trim();
    if (!text) throw new KbError("The sanitized text cannot be empty.");
    const residual = residualPhrases(text, await protectedPhrases(doc.id));
    if (residual.length) throw new KbError(`The edit reintroduces ${residual.length} confidential term(s) detected in this document. Remove them before saving.`, 422);
    const leaks = structuralLeaks(text);
    if (leaks.length) throw new KbError(`The edit contains sensitive patterns: ${leaks.join(", ")}.`, 422);
    await db.query("UPDATE sections SET sanitized_text = $2, edited = true WHERE id = $1", [sectionId, text]);
  }
  if (patch.decision) {
    if (patch.decision === "approved") {
      const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM detections WHERE section_id = $1 AND status = 'needs_decision'", [sectionId]);
      if (n > 0) throw new KbError("Resolve the detections in this section before approving it.", 409);
    }
    await db.query("UPDATE sections SET decision = $2, reviewed_by = $3, reviewed_at = now() WHERE id = $1", [sectionId, patch.decision, actor.email]);
  }
  const pick = <T extends string>(values: string[] | undefined, allowed: readonly T[]) => values?.filter((v): v is T => allowed.includes(v as T));
  const types = pick(patch.knowledgeTypes, Object.keys(KNOWLEDGE_TYPES));
  const sols = pick(patch.solutions, solutions.map((s) => s.slug));
  const axes = pick(patch.axes, Object.keys(AXES));
  if (types) await db.query("UPDATE sections SET knowledge_types = $2 WHERE id = $1", [sectionId, types]);
  if (sols) {
    const domains = [...new Set(solutions.filter((s) => sols.includes(s.slug)).map((s) => s.domain))];
    await db.query("UPDATE sections SET solutions = $2, domains = $3 WHERE id = $1", [sectionId, sols, domains]);
  }
  if (axes) await db.query("UPDATE sections SET axes = $2 WHERE id = $1", [sectionId, axes]);
  if (patch.evidenceType && patch.evidenceType in EVIDENCE_TYPES) {
    await db.query("UPDATE sections SET evidence_type = $2 WHERE id = $1", [sectionId, patch.evidenceType]);
  }
  await audit(actor, "section.update", { type: "section", id: sectionId }, { document: doc.id, fields: Object.keys(patch) });
}

/* ------------------------------------------------------------------ */
/* Lifecycle actions                                                   */
/* ------------------------------------------------------------------ */
export type DocumentAction = "approve" | "reject" | "index" | "publish" | "archive" | "reopen" | "reprocess";

export async function documentAction(id: string, action: DocumentAction, actor: Actor, options: { approveRemaining?: boolean } = {}) {
  const doc = await getDoc(id);
  const db = await privateDb();
  switch (action) {
    case "approve": {
      if (doc.status !== "pending_review") throw new KbError("Only documents pending review can be approved. Resolve all detections first.", 409);
      if (options.approveRemaining) {
        const blocked = await db.query<{ id: string }>(
          "SELECT DISTINCT s.id FROM sections s JOIN detections d ON d.section_id = s.id WHERE s.document_id = $1 AND s.decision = 'pending' AND d.status = 'needs_decision'",
          [id],
        );
        if (blocked.length) throw new KbError("Some sections still have unresolved detections.", 409);
        await db.query("UPDATE sections SET decision = 'approved', reviewed_by = $2, reviewed_at = now() WHERE document_id = $1 AND decision = 'pending'", [id, actor.email]);
      }
      const counts = await db.query<{ decision: string; n: number }>("SELECT decision, count(*)::int AS n FROM sections WHERE document_id = $1 GROUP BY decision", [id]);
      const count = (d: string) => counts.find((c) => c.decision === d)?.n ?? 0;
      if (count("pending") > 0) throw new KbError("Approve or reject every section first, or choose to approve the remaining sections.", 409);
      if (count("approved") === 0) throw new KbError("At least one section must be approved.", 409);
      const approved = await db.query<{ sanitized_text: string }>("SELECT sanitized_text FROM sections WHERE document_id = $1 AND decision = 'approved'", [id]);
      const residual = residualPhrases(approved.map((s) => s.sanitized_text).join("\n"), await protectedPhrases(id));
      if (residual.length) throw new KbError("Approved sections still contain confidential terms. Re-run sanitization or edit them.", 422);
      await setStatus(id, "approved", { approved_at: new Date(), approved_by: actor.email });
      await enqueue("index", id);
      break;
    }
    case "reject":
      await deleteDocumentChunks(id);
      await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
      await setStatus(id, "rejected");
      break;
    case "index":
      if (!["approved", "indexed", "published"].includes(doc.status)) throw new KbError("Only approved documents can be indexed.", 409);
      await enqueue("index", id);
      break;
    case "publish":
      if (doc.status !== "indexed") throw new KbError("Only indexed documents can be published.", 409);
      await setChunkStatus(id, "published");
      await setStatus(id, "published", { published_at: new Date(), published_by: actor.email });
      for (const other of await db.query<{ id: string }>("SELECT id FROM documents WHERE family_id = $1 AND id <> $2 AND status = 'published'", [doc.family_id, id])) {
        await deleteDocumentChunks(other.id);
        await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [other.id]);
        await setStatus(other.id, "archived");
        await audit(actor, "document.archive", { type: "document", id: other.id }, { reason: "superseded", by: id });
      }
      break;
    case "archive":
      await deleteDocumentChunks(id);
      await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
      await setStatus(id, "archived");
      break;
    case "reopen":
      if (!["approved", "indexed", "published", "archived", "rejected"].includes(doc.status)) throw new KbError("This document is already open for review.", 409);
      await deleteDocumentChunks(id);
      await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
      await setStatus(id, "pending_review");
      await resanitizeDocument(id);
      break;
    case "reprocess":
      if (!doc.storage_key) throw new KbError("The original file was removed under the retention policy and cannot be reprocessed.", 409);
      await deleteDocumentChunks(id);
      await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
      await db.query("DELETE FROM detections WHERE document_id = $1", [id]);
      await db.query("DELETE FROM sections WHERE document_id = $1", [id]);
      await setStatus(id, "uploaded");
      await enqueue("process", id);
      break;
  }
  await audit(actor, `document.${action}`, { type: "document", id });
}

/** Chunks, embeds and writes approved sections to the knowledge index. */
export async function indexDocument(id: string): Promise<void> {
  const doc = await getDoc(id);
  if (!["approved", "indexed", "published"].includes(doc.status)) return;
  // Never mix vectors from different embedding models in one index.
  const embedding = await indexEmbeddingStatus();
  if (!embedding.compatible) {
    throw new KbError(`The index was built with ${embedding.built} but the configuration is now ${embedding.current}. Rebuild the index from the dashboard first.`, 409);
  }
  const db = await privateDb();
  const rows = await db.query<SectionRow>("SELECT * FROM sections WHERE document_id = $1 AND decision = 'approved' ORDER BY ordinal", [id]);
  const approved: ApprovedSection[] = rows.map((r) => ({
    id: r.id,
    ordinal: r.ordinal,
    kind: r.kind,
    sanitizedPath: r.sanitized_path,
    text: r.sanitized_text,
    knowledgeTypes: r.knowledge_types,
    solutions: r.solutions,
    domains: r.domains,
    axes: r.axes,
    technologies: r.technologies,
    evidenceType: r.evidence_type,
  }));
  const chunks = chunkSections(approved);
  const residual = residualPhrases(chunks.map((c) => `${c.sectionPath}\n${c.text}`).join("\n"), await protectedPhrases(id));
  if (residual.length) {
    await setStatus(id, doc.status, { error: "Indexing stopped: confidential terms were found in approved text." });
    throw new KbError("Indexing stopped: confidential terms were found in approved text.", 422);
  }
  const status = doc.status === "published" ? "published" : "indexed";
  await writeChunks(id, doc.version, doc.category, chunks, status);
  await db.transaction(async (tx) => {
    await tx.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
    for (const c of chunks) for (const sid of c.sectionIds) {
      await tx.query("INSERT INTO chunk_sources (chunk_id, section_id, document_id) VALUES ($1,$2,$3)", [c.id, sid, id]);
    }
  });
  await setStatus(id, status, { error: null });
}

export async function deleteDocument(id: string, actor: Actor) {
  const doc = await getDoc(id);
  const db = await privateDb();
  if (doc.storage_key) await deleteOriginal(doc.storage_key);
  await deleteDocumentChunks(id);
  await deleteDocumentFingerprints(id);
  await db.query("DELETE FROM chunk_sources WHERE document_id = $1", [id]);
  await db.query("DELETE FROM jobs WHERE document_id = $1", [id]);
  await db.query("DELETE FROM documents WHERE id = $1", [id]);
  await audit(actor, "document.delete", { type: "document", id }, { version: doc.version });
}

/** Removes original files and original text after the retention period. */
export async function applyRetention(actor: Actor | null) {
  const { originalsDays, tracesDays } = kbConfig().retention;
  const db = await privateDb();
  let purged = 0;
  if (originalsDays) {
    const rows = await db.query<{ id: string; storage_key: string | null }>(
      `SELECT id, storage_key FROM documents WHERE originals_purged_at IS NULL
        AND status IN ('approved','indexed','published','archived','rejected') AND updated_at < now() - ($1 || ' days')::interval`,
      [String(originalsDays)],
    );
    for (const r of rows) {
      if (r.storage_key) await deleteOriginal(r.storage_key);
      await db.query("UPDATE sections SET original_enc = NULL WHERE document_id = $1", [r.id]);
      await db.query("UPDATE documents SET storage_key = NULL, metadata_enc = NULL, originals_purged_at = now() WHERE id = $1", [r.id]);
      purged++;
    }
  }
  await (await indexDb()).query("DELETE FROM answer_traces WHERE at < now() - ($1 || ' days')::interval", [String(tracesDays)]);
  await audit(actor, "maintenance.retention", { type: "system" }, { purgedOriginals: purged, originalsDays, tracesDays });
  return { purged };
}

/* ------------------------------------------------------------------ */
/* Queries for the portal                                              */
/* ------------------------------------------------------------------ */
export async function listDocuments(showOriginalNames: boolean) {
  const rows = await (await privateDb()).query<DocRow>("SELECT * FROM documents ORDER BY updated_at DESC");
  return rows.map((r) => ({
    id: r.id,
    familyId: r.family_id,
    version: r.version,
    status: r.status,
    category: r.category,
    publicLabel: r.public_label,
    originalName: showOriginalNames ? decryptText(r.original_name_enc) : null,
    sizeBytes: r.size_bytes,
    uploadedBy: showOriginalNames ? r.uploaded_by : null,
    updatedAt: new Date(r.updated_at).toISOString(),
    error: r.error,
    summary: r.summary,
  }));
}

export interface ReviewSegment {
  text: string;
  detectionId?: string;
  category?: string;
  status?: string;
}

const toSegments = (segments: Segment[], ids: string[]): ReviewSegment[] =>
  segments.map((s) => (s.replaced ? { text: s.text, detectionId: ids[s.replaced.index], category: s.replaced.category, status: s.replaced.status } : { text: s.text }));

export async function documentDetail(id: string, showOriginal: boolean) {
  const db = await privateDb();
  const doc = await getDoc(id);
  const sections = await db.query<SectionRow>("SELECT * FROM sections WHERE document_id = $1 ORDER BY ordinal", [id]);
  const detRows = await db.query<DetectionRow>("SELECT * FROM detections WHERE document_id = $1 ORDER BY location, start_offset NULLS FIRST", [id]);
  const family = await db.query<{ id: string; version: number; status: string; updated_at: Date }>(
    "SELECT id, version, status, updated_at FROM documents WHERE family_id = $1 ORDER BY version DESC",
    [doc.family_id],
  );

  const detections = detRows.map((d) => ({
    id: d.id,
    sectionId: d.section_id,
    location: d.location,
    category: d.category,
    categoryLabel: CATEGORIES[d.category]?.label ?? d.category,
    detector: d.detector,
    original: showOriginal ? decryptText(d.original_enc) : null,
    replacement: d.replacement,
    confidence: d.confidence,
    status: d.status,
    /** Same text in the same document: decided together. */
    group: d.fingerprint.slice(0, 16),
  }));

  return {
    document: {
      id: doc.id,
      familyId: doc.family_id,
      version: doc.version,
      status: doc.status,
      statusLabel: STATUS_LABELS[doc.status],
      category: doc.category,
      publicLabel: doc.public_label,
      originalName: showOriginal ? decryptText(doc.original_name_enc) : null,
      mime: doc.mime,
      sizeBytes: doc.size_bytes,
      uploadedBy: showOriginal ? doc.uploaded_by : null,
      createdAt: new Date(doc.created_at).toISOString(),
      updatedAt: new Date(doc.updated_at).toISOString(),
      processedAt: doc.processed_at ? new Date(doc.processed_at).toISOString() : null,
      approvedBy: doc.approved_by,
      error: doc.error,
      flags: doc.flags,
      ocrUsed: doc.ocr_used,
      originalsPurged: Boolean(doc.originals_purged_at),
      metadata: showOriginal && doc.metadata_enc ? decryptJson<Record<string, string>>(doc.metadata_enc) : null,
      sanitizedMetadata: doc.sanitized_metadata,
      summary: doc.summary,
    },
    versions: family.map((f) => ({ id: f.id, version: f.version, status: f.status, updatedAt: new Date(f.updated_at).toISOString() })),
    detections,
    sections: sections.map((s) => {
      const own = detRows.filter((d) => d.section_id === s.id && d.start_offset !== null);
      const spans = own.map((d) => ({ start: d.start_offset!, end: d.end_offset!, replacement: d.replacement, category: d.category, status: d.status }));
      const ids = own.map((d) => d.id);
      let originalSegments: ReviewSegment[] | null = null;
      let sanitizedSegments: ReviewSegment[] = [{ text: s.sanitized_text }];
      if (s.original_enc) {
        const original = decryptText(s.original_enc);
        if (showOriginal) {
          const sorted = own.slice().sort((a, b) => a.start_offset! - b.start_offset!);
          originalSegments = [];
          let cursor = 0;
          for (const d of sorted) {
            if (d.start_offset! < cursor) continue;
            if (d.start_offset! > cursor) originalSegments.push({ text: original.slice(cursor, d.start_offset!) });
            originalSegments.push({ text: original.slice(d.start_offset!, d.end_offset!), detectionId: d.id, category: d.category, status: d.status });
            cursor = d.end_offset!;
          }
          if (cursor < original.length) originalSegments.push({ text: original.slice(cursor) });
        }
        if (!s.edited) sanitizedSegments = toSegments(applyDetections(original, spans).segments, ids);
      }
      return {
        id: s.id,
        ordinal: s.ordinal,
        kind: s.kind,
        sanitizedPath: s.sanitized_path,
        originalPath: showOriginal && s.path_enc ? decryptJson<string[]>(s.path_enc).join(" > ") : null,
        sanitizedText: s.sanitized_text,
        originalSegments,
        sanitizedSegments,
        edited: s.edited,
        decision: s.decision,
        knowledgeTypes: s.knowledge_types,
        solutions: s.solutions,
        domains: s.domains,
        axes: s.axes,
        technologies: s.technologies,
        evidenceType: s.evidence_type,
        risk: s.risk,
        reviewNotes: s.review_notes,
        unresolved: own.filter((d) => d.status === "needs_decision").length,
      };
    }),
  };
}

export type DocumentDetail = Awaited<ReturnType<typeof documentDetail>>;

registerJobHandler("process", processDocument);
registerJobHandler("index", indexDocument);

export type { Detection };
