import { kbConfig } from "../config";
import { normalizeText } from "../crypto";

/**
 * Embedding providers. Only approved, sanitized text and visitor questions
 * are ever embedded; original documents never reach an embedding service.
 *
 * local-hash: offline feature-hashing embedder (lexical, multilingual
 *   including Arabic). Works without any network access; good for
 *   development, weaker than semantic models for paraphrased questions.
 * voyage: Voyage AI embeddings API (semantic).
 * openai-compatible: any /embeddings endpoint, including self-hosted
 *   servers (for example a local model server), for on-premises use.
 */

export type EmbedPurpose = "document" | "query";

const STOP = new Set(
  ("the a an and or of to in for on with by from as is are be was were will would this that these those it its at into their " +
    "our we you your can may shall must not what which who how does do about than then there here also such use using used " +
    "في من على إلى الى عن مع هذا هذه التي الذي ذلك كان يكون هو هي و أو ثم").split(" "),
);

function stem(t: string): string {
  if (/^[؀-ۿ]/.test(t)) return t.replace(/^(وال|بال|كال|فال|لل|ال)/, "").replace(/(ات|ون|ين|ية|ه)$/, "") || t;
  if (t.length <= 4) return t;
  return t.replace(/(ational|ations|ation|ments|ment|ings|ing|ions|ion|ness|ities|ity|ers|er|ies|ied|ed|es|ly|s)$/, (m) => (t.length - m.length >= 3 ? "" : m));
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function hashEmbed(text: string, dims: number): number[] {
  const v = new Float64Array(dims);
  const tokens = normalizeText(text).split(" ").filter((t) => t && !STOP.has(t));
  const stems = tokens.map(stem);
  const add = (feature: string, weight: number) => {
    const h = fnv1a(feature);
    v[h % dims] += (h & 0x80000000 ? 1 : -1) * weight;
  };
  stems.forEach((s, i) => {
    add(`w:${s}`, 1);
    if (i + 1 < stems.length) add(`b:${s}_${stems[i + 1]}`, 0.6);
    const padded = `^${s}$`;
    for (let j = 0; j + 4 <= padded.length; j++) add(`c:${padded.slice(j, j + 4)}`, 0.3);
  });
  let norm = 0;
  for (const x of v) norm += x * x;
  norm = Math.sqrt(norm) || 1;
  return Array.from(v, (x) => x / norm);
}

async function postJson(url: string, body: unknown, headers: Record<string, string>): Promise<unknown> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Embedding provider returned HTTP ${res.status}`);
  return res.json();
}

export async function embed(texts: string[], purpose: EmbedPurpose): Promise<number[][]> {
  const { embedding } = kbConfig();
  if (!texts.length) return [];
  let vectors: number[][];
  if (embedding.provider === "local-hash") {
    vectors = texts.map((t) => hashEmbed(t, embedding.dimensions));
  } else if (embedding.provider === "voyage") {
    const data = (await postJson(
      "https://api.voyageai.com/v1/embeddings",
      { input: texts, model: embedding.model, input_type: purpose === "query" ? "query" : "document", output_dimension: embedding.dimensions },
      { Authorization: `Bearer ${embedding.apiKey}` },
    )) as { data: { embedding: number[] }[] };
    vectors = data.data.map((d) => d.embedding);
  } else {
    const data = (await postJson(
      `${embedding.url!.replace(/\/$/, "")}/embeddings`,
      { input: texts, model: embedding.model, dimensions: embedding.dimensions },
      embedding.apiKey ? { Authorization: `Bearer ${embedding.apiKey}` } : {},
    )) as { data: { embedding: number[] }[] };
    vectors = data.data.map((d) => d.embedding);
  }
  for (const v of vectors) {
    if (v.length !== embedding.dimensions) {
      throw new Error(`Embedding has ${v.length} dimensions; KB_EMBEDDING_DIMENSIONS is ${embedding.dimensions}.`);
    }
  }
  return vectors;
}

export const toPgVector = (v: number[]) => `[${v.map((x) => (Number.isFinite(x) ? x.toFixed(6) : "0")).join(",")}]`;
export const fromPgVector = (s: string) => s.replace(/[[\]]/g, "").split(",").map(Number);

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na * nb) || 1);
}
