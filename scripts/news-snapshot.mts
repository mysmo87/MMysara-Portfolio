// Writes public/news-snapshot.json for static deployments (GitHub Pages).
// Headlines come only from the configured feeds; nothing is generated.
// Run: npm run news:snapshot
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { NewsFeedResponse } from "../src/lib/news-types";
import { collectHeadlines } from "../src/server/news/service";

const items = await collectHeadlines();
const snapshot: NewsFeedResponse = {
  status: items.length > 0 ? "cached" : "unavailable",
  items,
  updatedAt: items.length > 0 ? new Date().toISOString() : null,
  refreshAfterSeconds: 1800,
};

const file = path.join(process.cwd(), "public", "news-snapshot.json");
mkdirSync(path.dirname(file), { recursive: true });
writeFileSync(file, JSON.stringify(snapshot));
console.log(`news snapshot: ${items.length} headlines`);
