import type { Auxiliary, Block, Extracted } from "../types";
import { readZipParts } from "../zip";
import { connectorFlows, graphicPartFilter, graphicRefs, graphicsWarning, graphicText, relsPathFor, withoutFallbacks } from "./graphics";
import { documentProperties, externalLinks, paragraphs, xmlText } from "./ooxml";

const num = (name: string) => Number(name.match(/(\d+)\.xml$/)?.[1] ?? 0);

export async function extractPptx(data: Buffer): Promise<Extracted> {
  const graphicParts = graphicPartFilter("ppt");
  const parts = readZipParts(
    data,
    (n) =>
      /^ppt\/slides\/slide\d+\.xml$/.test(n) ||
      /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n) ||
      /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(n) ||
      /^ppt\/comments\/.*\.xml$/.test(n) ||
      /^docProps\/(core|app)\.xml$/.test(n) ||
      graphicParts(n),
  );
  const blocks: Block[] = [];
  const auxiliary: Auxiliary[] = [];
  const read = { diagrams: 0, charts: 0, unreadable: 0, connectors: 0 };
  const slides = Object.keys(parts).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));

  for (const name of slides) {
    const n = num(name);
    // Alternate content is read once, from its preferred branch.
    const xml = withoutFallbacks(parts[name]);
    let title = "";
    const body: string[] = [];
    for (const sp of xml.match(/<p:sp(?=[\s>])[\s\S]*?<\/p:sp>/g) ?? []) {
      const isTitle = /<p:ph[^>]*type="(title|ctrTitle)"/.test(sp);
      const text = paragraphs(sp, "a:p");
      if (isTitle && !title) title = text.join(" ");
      else body.push(...text);
      const descr = sp.match(/<p:cNvPr[^>]*descr="([^"]*)"/)?.[1];
      if (descr) auxiliary.push({ kind: "alt-text", text: xmlText(descr) });
    }
    for (const pic of xml.match(/<p:pic>[\s\S]*?<\/p:pic>/g) ?? []) {
      const descr = pic.match(/<p:cNvPr[^>]*descr="([^"]*)"/)?.[1];
      if (descr) body.push(`Image: ${xmlText(descr)}`);
    }
    const heading = title || `Slide ${n}`;
    blocks.push({ kind: "heading", text: heading, level: 1, path: [], page: n });
    if (body.length) blocks.push({ kind: "paragraph", text: body.join("\n"), path: [heading], page: n });

    const flows = connectorFlows(xml);
    if (flows.length) {
      read.connectors++;
      blocks.push({ kind: "paragraph", text: `Diagram connections: ${flows.join("; ")}`, path: [heading], page: n });
    }

    for (const ref of graphicRefs(name, xml, parts[relsPathFor(name)])) {
      const text = graphicText(ref, parts);
      if (!text) {
        read.unreadable++;
        continue;
      }
      if (ref.kind === "diagram") {
        read.diagrams++;
        blocks.push({ kind: text.includes("\n") ? "list" : "paragraph", text, path: [heading], page: n });
      } else {
        read.charts++;
        blocks.push({ kind: text.includes("\n") ? "table" : "paragraph", text, path: [heading], page: n });
      }
    }

    for (const tbl of xml.match(/<a:tbl>[\s\S]*?<\/a:tbl>/g) ?? []) {
      const rows = (tbl.match(/<a:tr[ >][\s\S]*?<\/a:tr>/g) ?? []).map((tr) =>
        (tr.match(/<a:tc[ >][\s\S]*?<\/a:tc>/g) ?? []).map((tc) => paragraphs(tc, "a:p").join(" ")).join(" | "),
      );
      if (rows.length) blocks.push({ kind: "table", text: rows.join("\n"), path: [heading], page: n });
    }
    const notes = parts[`ppt/notesSlides/notesSlide${n}.xml`];
    if (notes) {
      const text = paragraphs(notes, "a:p").filter((t) => !/^\d+$/.test(t)).join("\n");
      if (text) blocks.push({ kind: "notes", text: `Speaker notes: ${text}`, path: [heading], page: n });
    }
  }
  for (const [name, xml] of Object.entries(parts)) {
    if (name.startsWith("ppt/comments/")) {
      for (const m of xml.matchAll(/<p:text>([\s\S]*?)<\/p:text>/g)) auxiliary.push({ kind: "comment", text: xmlText(m[1]) });
    }
  }
  externalLinks(Object.fromEntries(Object.entries(parts).filter(([n]) => n.endsWith(".rels")))).forEach((l) =>
    auxiliary.push({ kind: "hyperlink", text: l }),
  );

  return {
    blocks,
    metadata: documentProperties(parts["docProps/core.xml"], parts["docProps/app.xml"]),
    auxiliary,
    warnings: graphicsWarning(read),
    ocrUsed: false,
  };
}
