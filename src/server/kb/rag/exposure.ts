/**
 * Limits how much of any single document one visitor can retrieve within a
 * day, so approved documents cannot be reconstructed through repeated
 * queries. In memory; use a shared store for multi-instance hosting.
 */
const WINDOW_MS = 24 * 3_600_000;
const MAX_SHARE = 0.5;
const MIN_ALLOWED = 3;

type Ledger = Map<string, { since: number; chunks: Set<string> }>;
const g = globalThis as typeof globalThis & { __kbExposure?: Map<string, Ledger> };
const store: Map<string, Ledger> = (g.__kbExposure ??= new Map<string, Ledger>());

export function excludedDocuments(client: string, chunkCounts: Map<string, number>, now = Date.now()): string[] {
  const ledger = store.get(client);
  if (!ledger) return [];
  const out: string[] = [];
  for (const [doc, entry] of ledger) {
    if (now - entry.since > WINDOW_MS) {
      ledger.delete(doc);
      continue;
    }
    const total = chunkCounts.get(doc) ?? 0;
    if (entry.chunks.size >= Math.max(MIN_ALLOWED, Math.ceil(total * MAX_SHARE))) out.push(doc);
  }
  return out;
}

export function recordExposure(client: string, chunks: { id: string; documentId: string }[], now = Date.now()) {
  const ledger = store.get(client) ?? new Map();
  for (const c of chunks) {
    const entry = ledger.get(c.documentId) ?? { since: now, chunks: new Set<string>() };
    entry.chunks.add(c.id);
    ledger.set(c.documentId, entry);
  }
  store.set(client, ledger);
  if (store.size > 10_000) store.delete(store.keys().next().value!);
}

export function resetExposure() {
  store.clear();
}
