import { decodeEntities } from "@/server/news/normalize";
import type { Auxiliary, Block, Extracted } from "../types";
import { readZipParts } from "../zip";
import { documentProperties, externalLinks, xmlText } from "./ooxml";

const MAX_ROWS_PER_SHEET = 2000;
const ROWS_PER_BLOCK = 25;

function columnIndex(ref: string): number {
  const letters = ref.match(/^[A-Z]+/)?.[0] ?? "A";
  return [...letters].reduce((n, ch) => n * 26 + (ch.charCodeAt(0) - 64), 0) - 1;
}

export async function extractXlsx(data: Buffer): Promise<Extracted> {
  const parts = readZipParts(data, (n) =>
    n === "xl/workbook.xml" ||
    n === "xl/sharedStrings.xml" ||
    n === "xl/_rels/workbook.xml.rels" ||
    /^xl\/worksheets\/sheet\d+\.xml$/.test(n) ||
    /^xl\/worksheets\/_rels\/.*\.rels$/.test(n) ||
    /^xl\/comments\d*\.xml$/.test(n) ||
    /^docProps\/(core|app)\.xml$/.test(n),
  );
  const shared = (parts["xl/sharedStrings.xml"]?.match(/<si>[\s\S]*?<\/si>/g) ?? []).map((si) =>
    [...si.matchAll(/<t(?: [^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => decodeEntities(m[1])).join(""),
  );
  const rels = Object.fromEntries(
    [...(parts["xl/_rels/workbook.xml.rels"] ?? "").matchAll(/<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]),
  );
  const sheets = [...(parts["xl/workbook.xml"] ?? "").matchAll(/<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)].map((m) => ({
    name: decodeEntities(m[1]),
    file: `xl/${(rels[m[2]] ?? "").replace(/^\/?xl\//, "")}`,
  }));

  const blocks: Block[] = [];
  const auxiliary: Auxiliary[] = [];
  const warnings: string[] = [];

  for (const sheet of sheets) {
    const xml = parts[sheet.file];
    if (!xml) continue;
    const rows: string[][] = [];
    for (const row of xml.match(/<row\b[\s\S]*?<\/row>/g) ?? []) {
      if (rows.length >= MAX_ROWS_PER_SHEET) {
        warnings.push(`Sheet "${sheet.name}" was truncated to ${MAX_ROWS_PER_SHEET} rows.`);
        break;
      }
      const cells: string[] = [];
      for (const c of row.match(/<c\b[^>]*(?:\/>|>[\s\S]*?<\/c>)/g) ?? []) {
        const ref = c.match(/\br="([A-Z]+\d+)"/)?.[1] ?? "A1";
        const type = c.match(/\bt="([^"]+)"/)?.[1];
        const v = c.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        let value = "";
        if (type === "s" && v !== undefined) value = shared[Number(v)] ?? "";
        else if (type === "inlineStr") value = xmlText(c.match(/<is>([\s\S]*?)<\/is>/)?.[1] ?? "");
        else if (v !== undefined) value = decodeEntities(v);
        cells[columnIndex(ref)] = value.replace(/\s+/g, " ").trim();
      }
      if (cells.some((x) => x)) rows.push(Array.from(cells, (x) => x ?? ""));
    }
    if (!rows.length) continue;
    blocks.push({ kind: "heading", text: sheet.name, level: 1, path: [] });
    const header = rows[0].join(" | ");
    for (let i = 1; i < Math.max(rows.length, 2); i += ROWS_PER_BLOCK) {
      const body = rows.slice(i, i + ROWS_PER_BLOCK).map((r) => r.join(" | "));
      blocks.push({ kind: "table", text: [header, ...body].join("\n"), path: [sheet.name] });
    }
  }
  for (const [name, xml] of Object.entries(parts)) {
    if (/^xl\/comments/.test(name)) {
      for (const m of xml.match(/<comment\b[\s\S]*?<\/comment>/g) ?? []) auxiliary.push({ kind: "comment", text: xmlText(m) });
    }
  }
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
