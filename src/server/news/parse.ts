import { XMLParser } from "fast-xml-parser";
import type { NewsSource } from "@/content/types";
import type { NewsItem } from "@/lib/news-types";
import { categorize, cleanTitle, hashId, parseDate, safeUrl } from "./normalize";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  // Entities are decoded by our own allow-listed decoder, never expanded
  // from a document's DOCTYPE.
  processEntities: false,
  htmlEntities: false,
  parseTagValue: false,
  trimValues: true,
  isArray: (name) => name === "item" || name === "entry" || name === "link",
});

type Node = Record<string, unknown>;

const text = (value: unknown): unknown => {
  if (value && typeof value === "object" && "#text" in (value as Node)) {
    return (value as Node)["#text"];
  }
  return value;
};

function rssLink(links: unknown): unknown {
  if (!Array.isArray(links)) return text(links);
  for (const l of links) {
    const t = text(l);
    if (typeof t === "string" && t.trim()) return t;
    if (l && typeof l === "object" && typeof (l as Node)["@_href"] === "string") {
      return (l as Node)["@_href"];
    }
  }
  return undefined;
}

function atomLink(links: unknown): unknown {
  if (!Array.isArray(links)) return undefined;
  const nodes = links.filter((l): l is Node => !!l && typeof l === "object");
  const alternate =
    nodes.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? nodes[0];
  return alternate?.["@_href"];
}

/**
 * Parses an RSS 2.0 or Atom document into normalized headlines.
 * Items without a valid title or http(s) link are discarded.
 */
export function parseFeed(xml: string, source: NewsSource): NewsItem[] {
  let doc: Node;
  try {
    doc = parser.parse(xml) as Node;
  } catch {
    return [];
  }

  const rssItems = ((doc.rss as Node | undefined)?.channel as Node | undefined)?.item;
  const rdfItems = (doc["rdf:RDF"] as Node | undefined)?.item;
  const atomEntries = (doc.feed as Node | undefined)?.entry;

  const raw: { title: unknown; link: unknown; date: unknown }[] = [];
  if (Array.isArray(rssItems) || Array.isArray(rdfItems)) {
    for (const item of ((rssItems ?? rdfItems) as Node[])) {
      raw.push({
        title: text(item.title),
        link: rssLink(item.link) ?? text(item.guid),
        date: text(item.pubDate) ?? text(item["dc:date"]) ?? text(item.published),
      });
    }
  } else if (Array.isArray(atomEntries)) {
    for (const entry of atomEntries as Node[]) {
      raw.push({
        title: text(entry.title),
        link: atomLink(entry.link),
        date: text(entry.published) ?? text(entry.updated),
      });
    }
  }

  const keywords = source.keywords?.map((k) => k.toLowerCase());
  const items: NewsItem[] = [];
  for (const r of raw) {
    const title = cleanTitle(r.title);
    const url = safeUrl(r.link);
    if (!title || !url) continue;
    if (keywords && !keywords.some((k) => title.toLowerCase().includes(k))) continue;
    items.push({
      id: hashId(`${source.id}|${url}|${title}`),
      title,
      url,
      publisher: source.publisher,
      category: categorize(title, source.category),
      publishedAt: parseDate(r.date),
    });
  }
  return items;
}
