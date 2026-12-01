import mammoth from "mammoth";
import { parse, type HTMLElement } from "node-html-parser";
import type { Auxiliary, Block, Extracted } from "../types";
import { readZipParts } from "../zip";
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
    /^word\/_rels\/.*\.rels$/.test(n),
  );
  for (const [name, xml] of Object.entries(parts)) {
    if (/header|footer/.test(name)) paragraphs(xml, "w:p").forEach((t) => auxiliary.push({ kind: "header-footer", text: t }));
    if (/comments/.test(name)) paragraphs(xml, "w:p").forEach((t) => auxiliary.push({ kind: "comment", text: t }));
    if (/footnotes|endnotes/.test(name)) paragraphs(xml, "w:p").forEach((t) => blocks.push({ kind: "paragraph", text: t, path: ["Notes"] }));
  }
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
