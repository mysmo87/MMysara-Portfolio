import { decodeEntities } from "@/server/news/normalize";

/** Helpers for reading Office Open XML parts with simple, predictable patterns. */

export const xmlText = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, ""));

/** Text of each paragraph (w:p or a:p), joining its runs. */
export function paragraphs(xml: string, tag: "w:p" | "a:p"): string[] {
  const out: string[] = [];
  const t = tag === "w:p" ? "w:t" : "a:t";
  const re = new RegExp(`<${tag}[ >][\\s\\S]*?</${tag}>`, "g");
  for (const m of xml.match(re) ?? []) {
    const runs = [...m.matchAll(new RegExp(`<${t}(?: [^>]*)?>([\\s\\S]*?)</${t}>`, "g"))].map((r) => decodeEntities(r[1]));
    const text = runs.join("").replace(/\s+/g, " ").trim();
    if (text) out.push(text);
  }
  return out;
}

/** Core and extended document properties (title, author, company...). */
export function documentProperties(core?: string, app?: string): Record<string, string> {
  const meta: Record<string, string> = {};
  const pick = (xml: string | undefined, tag: string, key: string) => {
    const m = xml?.match(new RegExp(`<${tag}(?: [^>]*)?>([\\s\\S]*?)</${tag}>`));
    const value = m ? xmlText(m[1]).trim() : "";
    if (value) meta[key] = value;
  };
  pick(core, "dc:title", "title");
  pick(core, "dc:subject", "subject");
  pick(core, "dc:creator", "author");
  pick(core, "cp:lastModifiedBy", "lastModifiedBy");
  pick(core, "cp:keywords", "keywords");
  pick(core, "dc:description", "description");
  pick(core, "cp:category", "category");
  pick(app, "Company", "company");
  pick(app, "Manager", "manager");
  return meta;
}

/** External hyperlink targets from relationship parts. */
export function externalLinks(rels: Record<string, string>): string[] {
  const links: string[] = [];
  for (const xml of Object.values(rels)) {
    for (const m of xml.matchAll(/<Relationship\b[^>]*>/g)) {
      const tag = m[0];
      if (/TargetMode="External"/.test(tag) && /hyperlink/.test(tag)) {
        const target = tag.match(/Target="([^"]+)"/)?.[1];
        if (target) links.push(decodeEntities(target));
      }
    }
  }
  return links;
}
