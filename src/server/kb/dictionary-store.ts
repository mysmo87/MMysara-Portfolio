import { audit, type Actor } from "./audit";
import { decryptJson, decryptText, encryptJson, encryptText, newId } from "./crypto";
import { privateDb } from "./db";
import { replaceDictionaryFingerprints } from "./rag/index-store";
import { defaultReplacement, isCategory, type EntityCategory } from "./sanitize/categories";
import type { DictionaryEntry } from "./sanitize/dictionary";

/** Confidential entity dictionary, encrypted at rest in the private database. */

interface Row {
  id: string;
  term_enc: string;
  aliases_enc: string;
  category: string;
  replacement: string;
  active: boolean;
  notes: string;
  updated_at: Date;
}

export interface DictionaryInput {
  term: string;
  aliases?: string[];
  category: EntityCategory | "allow";
  replacement?: string;
  active?: boolean;
  notes?: string;
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 200);

export async function listDictionary(): Promise<(DictionaryEntry & { notes: string; updatedAt: string })[]> {
  const rows = await (await privateDb()).query<Row>("SELECT * FROM dictionary_entries ORDER BY updated_at DESC");
  return rows.map((r) => ({
    id: r.id,
    term: decryptText(r.term_enc),
    aliases: decryptJson<string[]>(r.aliases_enc),
    category: r.category as DictionaryEntry["category"],
    replacement: r.replacement,
    active: r.active,
    notes: r.notes,
    updatedAt: new Date(r.updated_at).toISOString(),
  }));
}

export async function activeDictionary(): Promise<DictionaryEntry[]> {
  return (await listDictionary()).filter((e) => e.active);
}

function validate(input: DictionaryInput) {
  const term = clean(input.term ?? "");
  if (term.length < 2) throw new Error("The term must be at least 2 characters.");
  if (input.category !== "allow" && !isCategory(input.category)) throw new Error("Unknown category.");
  const aliases = (input.aliases ?? []).map(clean).filter((a) => a.length >= 2).slice(0, 20);
  const replacement = input.category === "allow" ? "" : clean(input.replacement || defaultReplacement(input.category as EntityCategory));
  return { term, aliases, replacement };
}

/**
 * Keeps output-protection fingerprints in step with the dictionary. An
 * allow-list change can unblock words in any document, so it rebuilds all.
 */
async function syncFingerprints(allowListChanged = false) {
  if (allowListChanged) {
    const { rebuildAllFingerprints } = await import("./documents");
    await rebuildAllFingerprints();
    return;
  }
  const phrases = (await activeDictionary()).filter((e) => e.category !== "allow").flatMap((e) => [e.term, ...e.aliases]);
  await replaceDictionaryFingerprints(phrases);
}

export async function createDictionaryEntry(input: DictionaryInput, actor: Actor) {
  const { term, aliases, replacement } = validate(input);
  const id = newId();
  await (await privateDb()).query(
    "INSERT INTO dictionary_entries (id, term_enc, aliases_enc, category, replacement, active, notes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
    [id, encryptText(term), encryptJson(aliases), input.category, replacement, input.active ?? true, clean(input.notes ?? ""), actor.email],
  );
  await syncFingerprints(input.category === "allow");
  await audit(actor, "dictionary.create", { type: "dictionary", id }, { category: input.category });
  return id;
}

export async function updateDictionaryEntry(id: string, input: DictionaryInput, actor: Actor) {
  const { term, aliases, replacement } = validate(input);
  await (await privateDb()).query(
    "UPDATE dictionary_entries SET term_enc=$2, aliases_enc=$3, category=$4, replacement=$5, active=$6, notes=$7, updated_at=now() WHERE id=$1",
    [id, encryptText(term), encryptJson(aliases), input.category, replacement, input.active ?? true, clean(input.notes ?? "")],
  );
  await syncFingerprints(true);
  await audit(actor, "dictionary.update", { type: "dictionary", id }, { category: input.category });
}

export async function deleteDictionaryEntry(id: string, actor: Actor) {
  const [row] = await (await privateDb()).query<{ category: string }>("SELECT category FROM dictionary_entries WHERE id = $1", [id]);
  await (await privateDb()).query("DELETE FROM dictionary_entries WHERE id = $1", [id]);
  await syncFingerprints(row?.category === "allow");
  await audit(actor, "dictionary.delete", { type: "dictionary", id });
}
