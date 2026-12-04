import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { kbConfig } from "../../config";
import type { Auxiliary, Block, Extracted } from "../types";

const run = promisify(execFile);
const MIN_TEXT_PER_PAGE = 40;

const looksLikeHeading = (line: string) =>
  line.length > 2 &&
  line.length <= 90 &&
  !/[.,;:]$/.test(line) &&
  (/^(\d+(\.\d+)*\.?)\s+[A-Z]/.test(line) || /^[A-Z][A-Za-z&/,-]*(\s+[A-Z&][A-Za-z&/,-]*){0,7}$/.test(line) || /^[A-Z0-9 &/-]{4,}$/.test(line));

/** OCR for one page: render with pdftoppm, recognise with tesseract. */
async function ocrPage(pdfPath: string, page: number, workDir: string, languages: string): Promise<string> {
  const prefix = path.join(workDir, `p${page}`);
  await run("pdftoppm", ["-r", "200", "-png", "-f", String(page), "-l", String(page), pdfPath, prefix], { timeout: 60_000 });
  const image = (await readdir(workDir)).find((f) => f.startsWith(`p${page}`) && f.endsWith(".png"));
  if (!image) return "";
  const { stdout } = await run("tesseract", [path.join(workDir, image), "stdout", "-l", languages], {
    timeout: 120_000,
    maxBuffer: 20 * 1024 * 1024,
    // One thread per page: tesseract's OpenMP threads spin-wait and slow down
    // sharply when CPUs are shared (small hosting instances, parallel jobs).
    env: { ...process.env, OMP_THREAD_LIMIT: "1" },
  });
  return stdout;
}

async function ocrAvailable(): Promise<boolean> {
  try {
    await run("tesseract", ["--version"], { timeout: 5000 });
    await run("pdftoppm", ["-v"], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

function blocksFromPageText(text: string, page: number, path0: string[]): { blocks: Block[]; path: string[] } {
  const blocks: Block[] = [];
  const path = [...path0];
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/\s+/g, " ").trim());
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "paragraph", text: para.join(" "), path: [...path], page });
    para = [];
  };
  for (const line of lines) {
    if (!line) {
      flush();
      continue;
    }
    if (/^\d+$/.test(line)) continue; // page numbers
    if (looksLikeHeading(line) && para.length === 0) {
      const level = line.match(/^(\d+(\.\d+)*)/)?.[1].split(".").filter(Boolean).length ?? 1;
      path.splice(level - 1);
      blocks.push({ kind: "heading", text: line, level, path: [...path], page });
      path[level - 1] = line;
      continue;
    }
    para.push(line);
  }
  flush();
  return { blocks, path: path.filter(Boolean) };
}

export async function extractPdf(data: Buffer): Promise<Extracted> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const config = kbConfig();
  const blocks: Block[] = [];
  const auxiliary: Auxiliary[] = [];
  const warnings: string[] = [];
  const metadata: Record<string, string> = {};
  let ocrUsed = false;

  try {
    const meta = await pdf.getMetadata();
    const info = (meta.info ?? {}) as Record<string, unknown>;
    for (const [k, key] of [["Title", "title"], ["Author", "author"], ["Subject", "subject"], ["Keywords", "keywords"], ["Creator", "creator"]] as const) {
      if (typeof info[k] === "string" && (info[k] as string).trim()) metadata[key] = (info[k] as string).trim();
    }
  } catch {
    warnings.push("PDF metadata could not be read.");
  }

  const pageTexts: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    let text = "";
    let lastY: number | null = null;
    let lastH = 0;
    // Adds line breaks only up to the number needed, so wrapped lines stay in
    // one paragraph and a paragraph break is never doubled.
    const ensureBreaks = (n: number) => {
      const have = /\n*$/.exec(text)![0].length;
      if (text && have < n) text += "\n".repeat(n - have);
    };
    for (const item of content.items as { str?: string; transform?: number[]; hasEOL?: boolean; height?: number }[]) {
      if (typeof item.str !== "string") continue;
      const y = item.transform?.[5] ?? null;
      const h = item.height || Math.abs(item.transform?.[3] ?? 0) || lastH || 10;
      if (item.str && lastY !== null && y !== null) {
        // A paragraph break is a gap clearly larger than normal line spacing,
        // or a new line in a different font size (title, heading, body).
        const gap = Math.abs(y - lastY);
        const sizeChange = lastH > 0 && Math.abs(h - lastH) > 1.5;
        if (gap > Math.max(h, lastH, 6) * 1.75 || (gap > 2 && sizeChange)) ensureBreaks(2);
        else if (gap > 2) ensureBreaks(1);
      }
      text += item.str;
      if (item.hasEOL) ensureBreaks(1);
      if (item.str) {
        lastY = y;
        lastH = h;
      }
    }
    pageTexts.push(text);
    for (const a of (await page.getAnnotations()) as { subtype?: string; url?: string }[]) {
      if (a.subtype === "Link" && a.url) auxiliary.push({ kind: "hyperlink", text: a.url });
    }
  }

  const scanned = pageTexts.map((t, i) => (t.replace(/\s/g, "").length < MIN_TEXT_PER_PAGE ? i + 1 : 0)).filter(Boolean);
  if (scanned.length) {
    if (!config.ocr.enabled) {
      warnings.push(`${scanned.length} page(s) have no text layer and OCR is disabled.`);
    } else if (!(await ocrAvailable())) {
      warnings.push(`${scanned.length} page(s) need OCR, but tesseract or pdftoppm is not installed.`);
    } else {
      const workDir = await mkdtemp(path.join(os.tmpdir(), "kb-ocr-"));
      try {
        const pdfPath = path.join(workDir, "in.pdf");
        await writeFile(pdfPath, data, { mode: 0o600 });
        for (const p of scanned.slice(0, config.ocr.maxPages)) {
          pageTexts[p - 1] = await ocrPage(pdfPath, p, workDir, config.ocr.languages);
          ocrUsed = true;
        }
        if (scanned.length > config.ocr.maxPages) warnings.push(`OCR was limited to ${config.ocr.maxPages} pages.`);
      } catch (err) {
        warnings.push(`OCR failed: ${(err as Error).message.slice(0, 120)}`);
      } finally {
        await rm(workDir, { recursive: true, force: true });
      }
    }
  }

  let path0: string[] = [];
  pageTexts.forEach((text, i) => {
    const result = blocksFromPageText(text, i + 1, path0);
    blocks.push(...result.blocks);
    path0 = result.path;
  });
  return { blocks, metadata, auxiliary, warnings, ocrUsed };
}
