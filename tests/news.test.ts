import { describe, expect, it } from "vitest";
import type { NewsSource } from "@/content/types";
import type { NewsItem } from "@/lib/news-types";
import { canonicalUrl, cleanTitle, dedupe, safeUrl } from "@/server/news/normalize";
import { parseFeed } from "@/server/news/parse";
import { collectHeadlines } from "@/server/news/service";

const source: NewsSource = {
  id: "test",
  publisher: "Test Publisher",
  url: "https://example.org/feed",
  category: "Law Enforcement",
  enabled: true,
  permissionNote: "test",
};

const recent = new Date(Date.now() - 2 * 3600_000).toUTCString();

const rss = `<?xml version="1.0"?>
<rss version="2.0"><channel><title>Test</title>
  <item><title><![CDATA[Police &amp; partners dismantle <b>network</b>]]></title><link>https://example.org/a?utm_source=x</link><pubDate>${recent}</pubDate></item>
  <item><title>Unsafe link</title><link>javascript:alert(1)</link><pubDate>${recent}</pubDate></item>
  <item><title></title><link>https://example.org/empty</link></item>
  <item><title>Ransomware group targets hospitals</title><link>https://example.org/b</link><pubDate>${recent}</pubDate></item>
</channel></rss>`;

const atom = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom</title>
  <entry><title type="html">Money laundering ring exposed</title>
    <link rel="self" href="https://example.org/self"/>
    <link rel="alternate" href="https://example.org/atom-1"/>
    <updated>${new Date().toISOString()}</updated></entry>
</feed>`;

describe("parseFeed", () => {
  it("parses RSS, cleans titles and drops unsafe or empty items", () => {
    const items = parseFeed(rss, source);
    expect(items.map((i) => i.title)).toEqual([
      "Police & partners dismantle network",
      "Ransomware group targets hospitals",
    ]);
    expect(items[0].url).toBe("https://example.org/a?utm_source=x");
    expect(items[0].publishedAt).not.toBeNull();
    expect(items[1].category).toBe("Cybercrime");
  });

  it("parses Atom using the alternate link", () => {
    const [item] = parseFeed(atom, source);
    expect(item.url).toBe("https://example.org/atom-1");
    expect(item.category).toBe("Financial Crime");
  });

  it("applies source keyword filters", () => {
    const items = parseFeed(rss, { ...source, keywords: ["ransomware"] });
    expect(items).toHaveLength(1);
  });

  it("returns nothing for malformed documents", () => {
    expect(parseFeed("<html><body>not a feed", source)).toEqual([]);
  });
});

describe("normalization", () => {
  it("only accepts http(s) URLs without credentials", () => {
    expect(safeUrl("https://example.org/x")).toBe("https://example.org/x");
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("https://user:pass@example.org")).toBeNull();
    expect(safeUrl("not a url")).toBeNull();
  });

  it("strips markup from titles", () => {
    expect(cleanTitle("<script>alert(1)</script>Headline")).toBe("alert(1) Headline");
    expect(cleanTitle("&lt;b&gt;Bold&lt;/b&gt; claim")).toBe("Bold claim");
  });

  it("canonicalizes tracking parameters away", () => {
    expect(canonicalUrl("https://www.example.org/a/?utm_source=x&id=2#top")).toBe("example.org/a?id=2");
  });

  it("removes duplicate URLs and duplicate headlines", () => {
    const base: NewsItem = {
      id: "1",
      title: "Same headline",
      url: "https://example.org/a",
      publisher: "P",
      category: "Law Enforcement",
      publishedAt: null,
    };
    const out = dedupe([
      base,
      { ...base, id: "2", url: "https://example.org/a?utm_campaign=y" },
      { ...base, id: "3", url: "https://other.org/z", title: "Same  Headline!" },
      { ...base, id: "4", url: "https://other.org/new", title: "Different story" },
    ]);
    expect(out.map((i) => i.id)).toEqual(["1", "4"]);
  });
});

describe("collectHeadlines", () => {
  const item = (id: string, daysAgo: number, title = `Story ${id}`): NewsItem => ({
    id,
    title,
    url: `https://example.org/${id}`,
    publisher: "P",
    category: "Law Enforcement",
    publishedAt: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
  });

  it("merges sources, tolerates failures, drops stale items and sorts by date", async () => {
    const sources: NewsSource[] = [
      { ...source, id: "a" },
      { ...source, id: "b" },
      { ...source, id: "c", enabled: false },
      { ...source, id: "d", url: "" },
    ];
    const calls: string[] = [];
    const result = await collectHeadlines(sources, async (s) => {
      calls.push(s.id);
      if (s.id === "b") throw new Error("offline");
      return [item("old", 40), item("new", 0.1), item("mid", 3)];
    });
    expect(calls).toEqual(["a", "b"]);
    expect(result.map((i) => i.id)).toEqual(["new", "mid"]);
  });

  it("returns an empty list when every source fails", async () => {
    const result = await collectHeadlines([source], async () => {
      throw new Error("offline");
    });
    expect(result).toEqual([]);
  });
});
