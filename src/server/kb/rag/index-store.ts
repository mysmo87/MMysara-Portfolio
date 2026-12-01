import { indexDb } from "../db";
import type { Sql } from "../db/sql";
import { fingerprint, normalizeText } from "../crypto";
import { isGenericWord } from "../sanitize/detectors";
import { COMMON_ACRONYMS } from "../sanitize/engine";
import { embed, toPgVector } from "../embed";
import { embeddingText, type Chunk } from "./chunk";

/**
 * Public knowledge index: the only store the public AI Advisor reads.
 * Holds approved, sanitized chunks and keyed fingerprints of confidential
 * phrases, never originals, filenames or document metadata.
 */

export async function writeChunks(documentId: string, version: number, documentType: string, chunks: Chunk[], status: "indexed" | "published") {
  const db = await indexDb();
  const vectors = await embed(chunks.map(embeddingText), "document");
  await db.transaction(async (tx) => {
    await tx.query("DELETE FROM kb_chunks WHERE document_id = $1", [documentId]);
    for (const [i, c] of chunks.entries()) {
      await tx.query(
        `INSERT INTO kb_chunks (id, document_id, version, ordinal, text, section_path, public_reference, document_type, domains, solutions,
           technology_categories, knowledge_types, classification, evidence_type, status, embedding)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16::vector)`,
        [c.id, documentId, version, c.ordinal, c.text, c.sectionPath, c.publicReference, documentType, c.domains, c.solutions,
          c.technologyCategories, c.knowledgeTypes, c.classification, c.evidenceType, status, toPgVector(vectors[i])],
      );
    }
  });
  bumpVersion();
}

/**
 * Recreates the chunk table for the configured embedding model (needed when
 * the provider or dimensions change). Approved documents must be re-indexed.
 */
export async function rebuildIndexTable(provider: string, model: string, dimensions: number) {
  const { indexMigrations } = await import("../db/schema");
  const db = await indexDb();
  const ddl = indexMigrations(dimensions)[0];
  const table = ddl.slice(ddl.indexOf("CREATE TABLE kb_chunks"), ddl.indexOf("CREATE TABLE sensitive_fingerprints"));
  await db.transaction(async (tx) => {
    await tx.exec("DROP TABLE IF EXISTS kb_chunks");
    await tx.exec(table);
    await tx.query("INSERT INTO index_meta (key, value) VALUES ('embedding', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [`${provider}:${model}:${dimensions}`]);
  });
  bumpVersion();
}

export async function setChunkStatus(documentId: string, status: "indexed" | "published") {
  await (await indexDb()).query("UPDATE kb_chunks SET status = $2, updated_at = now() WHERE document_id = $1", [documentId, status]);
  bumpVersion();
}

export async function deleteDocumentChunks(documentId: string) {
  await (await indexDb()).query("DELETE FROM kb_chunks WHERE document_id = $1", [documentId]);
  bumpVersion();
}

export async function chunkCounts(): Promise<Map<string, number>> {
  const rows = await (await indexDb()).query<{ document_id: string; n: number }>(
    "SELECT document_id, count(*)::int AS n FROM kb_chunks WHERE status = 'published' GROUP BY document_id",
  );
  return new Map(rows.map((r) => [r.document_id, r.n]));
}

export async function publishedChunkCount(): Promise<number> {
  const rows = await (await indexDb()).query<{ n: number }>("SELECT count(*)::int AS n FROM kb_chunks WHERE status = 'published'");
  return rows[0]?.n ?? 0;
}

/* ------------------------------------------------------------------ */
/* Fingerprints                                                         */
/* ------------------------------------------------------------------ */
const COMMON = new Set(
  ("police national general federal ministry authority agency department directorate command force systems technologies solutions " +
    "consulting integration services group holdings company limited office council court customs immigration interior justice " +
    "security public affairs residency foreigners border smart digital strategic project programme program operation initiative " +
    "proposal technical colonel general major captain director manager engineer doctor the and of for").split(" "),
);

export interface FingerprintEntry {
  phrase: string;
  kind: string;
  documentId: string | null;
  /** Also protect single distinctive words of the phrase (default true). */
  tokens?: boolean;
  /** Extra test for single words, e.g. "never used in lower case in the source document". */
  isDistinctive?: (token: string) => boolean;
  /** A person's name: only the surname is protected on its own, never a first name. */
  person?: boolean;
}

/**
 * Everyday words an answer about public safety will naturally use. They are
 * never protected on their own (a name containing them is still protected
 * as a whole phrase, and documents still redact them where they name a client).
 */
const EVERYDAY = new Set(
  ("resilience resilient civic civil community communities citizen citizens society safety secure protection protective " +
    "airport airports aviation maritime vessel vessels building buildings block blocks framework frameworks " +
    "example examples sample samples case cases solution solutions customer customers partner partners social emergency " +
    "response prevention preparedness recovery harbor harbour city cities region regional national global international " +
    "local central northern southern eastern western north south east west").split(" "),
);

/** True for words the guard never protects on their own. */
export const isEverydayWord = (token: string) => {
  const t = token.toLowerCase();
  return COMMON.has(t) || EVERYDAY.has(t) || isGenericWord(t);
};

/**
 * Phrase variants fingerprinted for one confidential original: the full
 * phrase, plus its distinctive words (e.g. "Valoria") and acronyms (e.g.
 * "VNP"). Everyday and domain vocabulary ("data", "partners",
 * "intelligence") is never protected on its own, or ordinary answers would
 * be blocked.
 */
export function fingerprintVariants(original: string, options: Pick<FingerprintEntry, "tokens" | "isDistinctive" | "person"> = {}): string[] {
  const n = normalizeText(original.replace(/^(the|The)\s+/, ""));
  if (!n) return [];
  const variants = new Set<string>([n]);
  if (options.tokens === false) return [...variants];
  const acronyms = new Set(
    (original.match(/\b[A-Z][A-Z0-9]{2,7}\b/g) ?? []).filter((a) => !COMMON_ACRONYMS.has(a)).map((a) => a.toLowerCase()),
  );
  const words = n.split(" ");
  if (words.length < 2) return [...variants];
  for (const [i, token] of words.entries()) {
    if (options.person && i < words.length - 1) continue;
    if (acronyms.has(token)) {
      variants.add(token);
      continue;
    }
    if (token.length < 4 || /^\d+$/.test(token) || isEverydayWord(token)) continue;
    if (options.isDistinctive && !options.isDistinctive(token)) continue;
    variants.add(token);
  }
  return [...variants];
}

const ownerOf = (e: FingerprintEntry) => e.documentId ?? e.kind;

async function insertFingerprints(tx: Sql, entries: FingerprintEntry[]) {
  for (const e of entries) {
    for (const v of fingerprintVariants(e.phrase, e)) {
      await tx.query(
        "INSERT INTO sensitive_fingerprints (hash, kind, document_id, owner) VALUES ($1,$2,$3,$4) ON CONFLICT (hash, owner) DO NOTHING",
        [fingerprint(v), e.kind, e.documentId, ownerOf(e)],
      );
    }
  }
}

export async function addFingerprints(entries: FingerprintEntry[]) {
  if (!entries.length) return;
  const db = await indexDb();
  await db.transaction((tx) => insertFingerprints(tx, entries));
  bumpVersion();
}

/** Replaces one document's fingerprints atomically. */
export async function replaceDocumentFingerprints(documentId: string, entries: FingerprintEntry[]) {
  const db = await indexDb();
  await db.transaction(async (tx) => {
    await tx.query("DELETE FROM sensitive_fingerprints WHERE owner = $1", [documentId]);
    await insertFingerprints(tx, entries);
  });
  bumpVersion();
}

/** Replaces every fingerprint at once (used after the rules change). */
export async function replaceAllFingerprints(entries: FingerprintEntry[]) {
  const db = await indexDb();
  await db.transaction(async (tx) => {
    await tx.query("DELETE FROM sensitive_fingerprints");
    await insertFingerprints(tx, entries);
  });
  bumpVersion();
}

export async function replaceDictionaryFingerprints(phrases: string[]) {
  const db = await indexDb();
  await db.transaction(async (tx) => {
    await tx.query("DELETE FROM sensitive_fingerprints WHERE owner = 'dictionary'");
    await insertFingerprints(tx, phrases.map((phrase) => ({ phrase, kind: "dictionary", documentId: null })));
  });
  bumpVersion();
}

export async function getIndexMeta(key: string): Promise<string | null> {
  const rows = await (await indexDb()).query<{ value: string }>("SELECT value FROM index_meta WHERE key = $1", [key]);
  return rows[0]?.value ?? null;
}

export async function setIndexMeta(key: string, value: string) {
  await (await indexDb()).query(
    "INSERT INTO index_meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, value],
  );
}

export async function deleteDocumentFingerprints(documentId: string) {
  await (await indexDb()).query("DELETE FROM sensitive_fingerprints WHERE owner = $1", [documentId]);
  bumpVersion();
}

const g = globalThis as typeof globalThis & { __kbIndexVersion?: number; __kbFingerprintCache?: { version: number; set: Set<string> } };
const bumpVersion = () => {
  g.__kbIndexVersion = (g.__kbIndexVersion ?? 0) + 1;
};

/** All fingerprints, cached in memory and refreshed when the index changes. */
export async function fingerprintSet(): Promise<Set<string>> {
  const version = g.__kbIndexVersion ?? 0;
  if (g.__kbFingerprintCache && g.__kbFingerprintCache.version === version) return g.__kbFingerprintCache.set;
  const rows = await (await indexDb()).query<{ hash: string }>("SELECT hash FROM sensitive_fingerprints");
  const set = new Set(rows.map((r) => r.hash));
  g.__kbFingerprintCache = { version, set };
  return set;
}
