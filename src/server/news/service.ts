import { promises as fs } from "node:fs";
import path from "node:path";
import { newsSettings, newsSources } from "@/content/news-sources";
import type { NewsSource } from "@/content/types";
import type { NewsFeedResponse, NewsItem } from "@/lib/news-types";
import { dedupe } from "./normalize";
import { parseFeed } from "./parse";

const MAX_FEED_BYTES = 2_000_000;
const FAILURE_BACKOFF_MS = 5 * 60_000;

interface Snapshot {
  items: NewsItem[];
  fetchedAt: string;
}

interface NewsStore {
  verified: Snapshot | null;
  lastAttemptAt: number;
  lastAttemptOk: boolean;
  loadedFromDisk: boolean;
  inflight: Promise<void> | null;
}

// Kept on globalThis so development reloads do not reset the cache.
const g = globalThis as typeof globalThis & { __newsStore?: NewsStore };
const store: NewsStore = (g.__newsStore ??= {
  verified: null,
  lastAttemptAt: 0,
  lastAttemptOk: false,
  loadedFromDisk: false,
  inflight: null,
});

const config = () => ({
  enabled: process.env.NEWS_ENABLED !== "false",
  ttlMs: Math.max(5, Number(process.env.NEWS_REFRESH_MINUTES) || 20) * 60_000,
  // Always inside <project>/.cache; NEWS_CACHE_FILE only names the file.
  cacheFile: path.join(process.cwd(), ".cache", path.basename(process.env.NEWS_CACHE_FILE || "news.json")),
});

async function readLimited(res: Response, limit: number): Promise<string> {
  const declared = Number(res.headers.get("content-length"));
  if (declared && declared > limit) throw new Error("Feed too large");
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      throw new Error("Feed too large");
    }
    chunks.push(value);
  }
  return new TextDecoder("utf-8").decode(Buffer.concat(chunks));
}

async function fetchSource(source: NewsSource): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), newsSettings.fetchTimeoutMs);
  try {
    const res = await fetch(source.url, {
      signal: controller.signal,
      cache: "no-store",
      redirect: "follow",
      headers: {
        "User-Agent": newsSettings.userAgent,
        Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseFeed(await readLimited(res, MAX_FEED_BYTES), source);
  } finally {
    clearTimeout(timer);
  }
}

const byDateDesc = (a: NewsItem, b: NewsItem) => {
  if (a.publishedAt && b.publishedAt) return b.publishedAt.localeCompare(a.publishedAt);
  if (a.publishedAt) return -1;
  if (b.publishedAt) return 1;
  return 0;
};

/** Fetches every enabled source and returns merged, recent, de-duplicated headlines. */
export async function collectHeadlines(
  sources: NewsSource[] = newsSources,
  fetcher: (s: NewsSource) => Promise<NewsItem[]> = fetchSource,
): Promise<NewsItem[]> {
  const active = sources.filter((s) => s.enabled && s.url);
  const results = await Promise.allSettled(active.map((s) => fetcher(s)));
  const cutoff = Date.now() - newsSettings.maxAgeDays * 86_400_000;

  const merged: NewsItem[] = [];
  results.forEach((r, i) => {
    if (r.status !== "fulfilled") {
      console.warn(`[news] ${active[i].id} unavailable: ${String(r.reason).slice(0, 120)}`);
      return;
    }
    const recent = r.value
      .filter((item) => !item.publishedAt || Date.parse(item.publishedAt) >= cutoff)
      .sort(byDateDesc)
      .slice(0, newsSettings.maxItemsPerSource);
    merged.push(...recent);
  });

  return dedupe(merged.sort(byDateDesc)).slice(0, newsSettings.maxItems);
}

async function loadFromDisk(file: string) {
  if (store.loadedFromDisk) return;
  store.loadedFromDisk = true;
  try {
    const parsed = JSON.parse(await fs.readFile(file, "utf8")) as Snapshot;
    if (Array.isArray(parsed.items) && typeof parsed.fetchedAt === "string") {
      store.verified ??= parsed;
    }
  } catch {
    // No cache yet.
  }
}

async function saveToDisk(file: string, snapshot: Snapshot) {
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(snapshot), "utf8");
  } catch (err) {
    console.warn(`[news] could not write cache: ${String(err).slice(0, 120)}`);
  }
}

async function refresh(cacheFile: string) {
  store.lastAttemptAt = Date.now();
  const items = await collectHeadlines().catch(() => [] as NewsItem[]);
  store.lastAttemptOk = items.length > 0;
  if (store.lastAttemptOk) {
    store.verified = { items, fetchedAt: new Date().toISOString() };
    await saveToDisk(cacheFile, store.verified);
  }
}

export async function getNews(): Promise<NewsFeedResponse> {
  const { enabled, ttlMs, cacheFile } = config();
  if (!enabled) {
    return { status: "unavailable", items: [], updatedAt: null, refreshAfterSeconds: ttlMs / 1000 };
  }

  await loadFromDisk(cacheFile);

  const age = Date.now() - store.lastAttemptAt;
  const due = store.lastAttemptOk ? age >= ttlMs : age >= FAILURE_BACKOFF_MS;
  if (due) {
    store.inflight ??= refresh(cacheFile).finally(() => {
      store.inflight = null;
    });
    await store.inflight;
  }

  const refreshAfterSeconds = Math.round((store.lastAttemptOk ? ttlMs : FAILURE_BACKOFF_MS) / 1000);
  if (store.verified && store.verified.items.length > 0) {
    return {
      status: store.lastAttemptOk ? "live" : "cached",
      items: store.verified.items,
      updatedAt: store.verified.fetchedAt,
      refreshAfterSeconds,
    };
  }
  return { status: "unavailable", items: [], updatedAt: null, refreshAfterSeconds };
}
