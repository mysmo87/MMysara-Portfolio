import type { Auxiliary, Block, Extracted } from "../types";

const isHeadingLine = (line: string) =>
  line.length <= 90 &&
  !/[.,;:]$/.test(line) &&
  (/^(\d+(\.\d+)*\.?)\s+\S/.test(line) || (/^[A-Z0-9][A-Z0-9 &/,-]{3,}$/.test(line) && /[A-Z]{3}/.test(line)));

/** Plain text: paragraphs separated by blank lines, numbered or upper-case lines as headings. */
export function extractText(data: Buffer): Extracted {
  const text = data.toString("utf8").replace(/\r\n?/g, "\n");
  const blocks: Block[] = [];
  const path: string[] = [];
  for (const para of text.split(/\n\s*\n/)) {
    const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.length === 1 && isHeadingLine(lines[0])) {
      const level = lines[0].match(/^(\d+(\.\d+)*)/)?.[1].split(".").filter(Boolean).length ?? 1;
      path.splice(level - 1);
      blocks.push({ kind: "heading", text: lines[0], level, path: [...path] });
      path[level - 1] = lines[0];
      continue;
    }
    const isList = lines.every((l) => /^([-*•]|\d+[.)])\s+/.test(l));
    blocks.push({ kind: isList ? "list" : "paragraph", text: lines.join(isList ? "\n" : " "), path: path.filter(Boolean) });
  }
  return { blocks, metadata: {}, auxiliary: [], warnings: [], ocrUsed: false };
}

/** Markdown: headings, tables, lists and paragraphs; links are recorded separately. */
export function extractMarkdown(data: Buffer): Extracted {
  const auxiliary: Auxiliary[] = [];
  const src = data
    .toString("utf8")
    .replace(/\r\n?/g, "\n")
    .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, (_m, alt: string) => (alt ? `\n\nImage: ${alt}\n\n` : ""))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) => {
      auxiliary.push({ kind: "hyperlink", text: href });
      return label;
    });
  const blocks: Block[] = [];
  const path: string[] = [];
  let buffer: string[] = [];
  let mode: "paragraph" | "table" | "list" | null = null;

  const flush = () => {
    if (buffer.length && mode) {
      const text = mode === "table"
        ? buffer.filter((l) => !/^\|?\s*:?-{2,}/.test(l)).map((l) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()).join(" | ")).join("\n")
        : buffer.join(mode === "list" ? "\n" : " ");
      const kind = text.startsWith("Image: ") ? "caption" : mode;
      if (text.trim()) blocks.push({ kind, text: text.trim(), path: path.filter(Boolean) });
    }
    buffer = [];
    mode = null;
  };

  for (const raw of src.split("\n")) {
    const line = raw.trim();
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      const level = heading[1].length;
      path.splice(level - 1);
      blocks.push({ kind: "heading", text: heading[2].trim(), level, path: path.filter(Boolean) });
      path[level - 1] = heading[2].trim();
      continue;
    }
    if (!line) {
      flush();
      continue;
    }
    const next = line.startsWith("|") ? "table" : /^([-*+]|\d+[.)])\s+/.test(line) ? "list" : "paragraph";
    if (mode && mode !== next) flush();
    mode = next;
    buffer.push(line);
  }
  flush();
  return { blocks, metadata: {}, auxiliary, warnings: [], ocrUsed: false };
}
