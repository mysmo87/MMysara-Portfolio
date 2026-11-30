import { categoryRules } from "@/content/news-sources";
import type { NewsCategory } from "@/content/types";
import type { NewsItem } from "@/lib/news-types";

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "-",
  mdash: "-",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "...",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/** Plain-text headline: tags removed, entities decoded, whitespace collapsed. */
export function cleanTitle(raw: unknown, maxLength = 180): string {
  if (typeof raw !== "string") return "";
  let text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  text = decodeEntities(text.replace(/<[^>]*>/g, " "));
  // Strip anything tag-like that decoding may have produced.
  text = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (text.length > maxLength) text = `${text.slice(0, maxLength - 3).trimEnd()}...`;
  return text;
}

/** Only absolute http(s) links are accepted, so feeds cannot inject script URLs. */
export function safeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const url = new URL(decodeEntities(raw.trim()));
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Canonical form used for duplicate detection. */
export function canonicalUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_|ref$|source$)/i.test(key)) u.searchParams.delete(key);
    }
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "");
    const query = u.searchParams.toString();
    return `${host}${path}${query ? `?${query}` : ""}`;
  } catch {
    return url;
  }
}

export function titleKey(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function categorize(title: string, fallback: NewsCategory): NewsCategory {
  for (const rule of categoryRules) {
    if (rule.pattern.test(title)) return rule.category;
  }
  return fallback;
}

export function parseDate(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const d = new Date(raw.trim());
  if (Number.isNaN(d.getTime())) return null;
  // Ignore dates in the future beyond a small clock-skew allowance.
  if (d.getTime() > Date.now() + 6 * 60 * 60 * 1000) return null;
  return d.toISOString();
}

/** Removes duplicates by canonical URL and by normalized headline. */
export function dedupe(items: NewsItem[]): NewsItem[] {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const out: NewsItem[] = [];
  for (const item of items) {
    const u = canonicalUrl(item.url);
    const t = titleKey(item.title);
    if (!t || seenUrls.has(u) || seenTitles.has(t)) continue;
    seenUrls.add(u);
    seenTitles.add(t);
    out.push(item);
  }
  return out;
}

export function hashId(input: string): string {
  // FNV-1a, enough for stable React keys.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
