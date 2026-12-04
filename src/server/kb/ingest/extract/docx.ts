import mammoth from "mammoth";
import { parse, type HTMLElement } from "node-html-parser";
import type { Auxiliary, Block, Extracted } from "../types";
import { readZipParts } from "../zip";
import { graphicPartFilter, graphicRefs, graphicsWarning, graphicText, withoutFallbacks } from "./graphics";
import { documentProperties, externalLinks, paragraphs } from "./ooxml";

function tableText(table: HTMLElement): string {
  return table
    .querySelectorAll("tr")
    .map((tr) =>
      tr
        .querySelectorAll("th,td")
        .map((c) => c.text.replace(/\s+/g, " ").trim())
        .join(" | "),
    )
    .filter((r) => r.replace(/[|\s]/g, ""))
    .join("\n");
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * SmartArt diagrams and charts, which the HTML conversion skips. Each one is
 * placed after the content of the heading it appears under.
 */
function addGraphics(blocks: Block[], parts: Record<string, string>): string[] {
  const doc = parts["word/document.xml"];
  if (!doc) return [];
  const xml = withoutFallbacks(doc);
  const refs = graphicRefs("word/document.xml", xml, parts["word/_rels/document.xml.rels"]);
  if (!refs.length) return [];

  // Headings in document order, as the converter maps them (Heading 1-6 styles).
  const headings: { at: number; level: number; text: string }[] = [];
  for (const m of xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const style = m[0].match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? "";
    const level = Number(/^heading\s?([1-6])$/i.exec(style)?.[1] ?? 0);
    if (!level) continue;
    const text = paragraphs(m[0], "w:p").join(" ").replace(/\s+/g, " ").trim();
    if (text) headings.push({ at: m.index ?? 0, level, text });
  }
  const pathAt = (at: number) => {
    const path: string[] = [];
    for (const h of headings) {
      if (h.at > at) break;
      path.splice(h.level - 1);
      path[h.level - 1] = h.text;
    }
    return path.filter(Boolean);
  };

  const read = { diagrams: 0, charts: 0, unreadable: 0, connectors: 0 };
  for (const ref of refs) {
    const text = graphicText(ref, parts);
    if (!text) {
      read.unreadable++;
      continue;
    }
    const path = pathAt(ref.at);
    const kind = ref.kind === "diagram" ? (text.includes("\n") ? "list" : "paragraph") : text.includes("\n") ? "table" : "paragraph";
    if (ref.kind === "diagram") read.diagrams++;
    else read.charts++;
    let after = -1;
    blocks.forEach((b, i) => {
      if (sameList(b.path, path) || (b.kind === "heading" && sameList([...b.path, b.text], path))) after = i;
    });
    const block: Block = { kind, text, path };
    if (after >= 0) blocks.splice(after + 1, 0, block);
    else blocks.push(block);
  }
  return graphicsWarning(read);
}

export async function extractDocx(data: Buffer): Promise<Extracted> {
  const warnings: string[] = [];
  const auxiliary: Auxiliary[] = [];
  const { value: html, messages } = await mammoth.convertToHtml(
    { buffer: data },
    { convertImage: mammoth.images.imgElement(async (image) => ({ src: "", alt: (image as { altText?: string }).altText ?? "" })) },
  );
  if (messages.some((m) => m.type === "error")) warnings.push("Some document elements could not be converted.");

  const root = parse(html);
  const blocks: Block[] = [];
  const path: string[] = [];

  for (const el of root.childNodes as HTMLElement[]) {
    if (!el.tagName) continue;
    const tag = el.tagName.toLowerCase();
    for (const a of el.querySelectorAll?.("a") ?? []) {
      const href = a.getAttribute("href");
      if (href && !href.startsWith("#")) auxiliary.push({ kind: "hyperlink", text: href });
    }
    for (const img of el.querySelectorAll?.("img") ?? []) {
      const alt = img.getAttribute("alt")?.trim();
      if (alt) blocks.push({ kind: "caption", text: `Image: ${alt}`, path: [...path] });
    }
    const heading = /^h([1-6])$/.exec(tag);
    if (heading) {
      const level = Number(heading[1]);
      const text = el.text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      path.splice(level - 1);
      path[level - 1] = text;
      blocks.push({ kind: "heading", text, level, path: path.filter(Boolean).slice(0, -1) });
    } else if (tag === "table") {
      const text = tableText(el);
      if (text) blocks.push({ kind: "table", text, path: path.filter(Boolean) });
    } else if (tag === "ul" || tag === "ol") {
      const items = el.querySelectorAll("li").map((li) => `- ${li.text.replace(/\s+/g, " ").trim()}`);
      if (items.length) blocks.push({ kind: "list", text: items.join("\n"), path: path.filter(Boolean) });
    } else {
      const text = el.text.replace(/\s+/g, " ").trim();
      if (text) blocks.push({ kind: "paragraph", text, path: path.filter(Boolean) });
    }
  }

  // Parts mammoth does not surface but which often carry customer identity.
  const parts = readZipParts(data, (n) =>
    /^docProps\/(core|app)\.xml$/.test(n) ||
    /^word\/(header|footer)\d*\.xml$/.test(n) ||
    /^word\/(comments|footnotes|endnotes)\.xml$/.test(n) ||
    n === "word/document.xml" ||
    /^word\/_rels\/.*\.rels$/.test(n) ||
    graphicPartFilter("word")(n),
  );
  for (const [name, xml] of Object.entries(parts)) {
    if (/header|footer/.test(name)) paragraphs(xml, "w:p").forEach((t) => auxiliary.push({ kind: "header-footer", text: t }));
    if (/comments/.test(name)) paragraphs(xml, "w:p").forEach((t) => auxiliary.push({ kind: "comment", text: t }));
    if (/footnotes|endnotes/.test(name)) paragraphs(xml, "w:p").forEach((t) => blocks.push({ kind: "paragraph", text: t, path: ["Notes"] }));
  }
  warnings.push(...addGraphics(blocks, parts));
  const deleted = [...(parts["word/document.xml"] ?? "").matchAll(/<w:delText(?: [^>]*)?>([\s\S]*?)<\/w:delText>/g)].map((m) => m[1]).join(" ").trim();
  if (deleted) auxiliary.push({ kind: "tracked-change", text: deleted });
  externalLinks(Object.fromEntries(Object.entries(parts).filter(([n]) => n.endsWith(".rels")))).forEach((l) =>
    auxiliary.push({ kind: "hyperlink", text: l }),
  );

  return {
    blocks,
    metadata: documentProperties(parts["docProps/core.xml"], parts["docProps/app.xml"]),
    auxiliary,
    warnings,
    ocrUsed: false,
  };
}
