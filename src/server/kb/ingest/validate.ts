import { spawn } from "node:child_process";
import { kbConfig } from "../config";
import { parseRels, resolvePart } from "./extract/graphics";
import type { FileKind } from "./types";
import { listZip, readZipParts } from "./zip";

/**
 * Workbooks that only hold a chart's data. Charts are read from the values
 * saved in the chart itself, so these are not unread embedded content.
 */
function chartWorkbooks(data: Buffer): Set<string> {
  const out = new Set<string>();
  const rels = readZipParts(data, (n) => /\/charts\/_rels\/chart(Ex)?\d+\.xml\.rels$/.test(n));
  for (const [relsName, xml] of Object.entries(rels)) {
    const chartPart = relsName.replace("/_rels/", "/").replace(/\.rels$/, "");
    for (const r of parseRels(xml).values()) {
      if (!r.external && /\/package$/.test(r.type)) out.add(resolvePart(chartPart, r.target));
    }
  }
  return out;
}

export interface ValidationResult {
  ok: boolean;
  kind?: FileKind;
  errors: string[];
  warnings: string[];
}

const EXTENSIONS: Record<string, FileKind> = {
  pdf: "pdf",
  docx: "docx",
  pptx: "pptx",
  xlsx: "xlsx",
  txt: "txt",
  md: "md",
  markdown: "md",
};

const OOXML_MAIN: Record<"docx" | "pptx" | "xlsx", string> = {
  docx: "word/document.xml",
  pptx: "ppt/presentation.xml",
  xlsx: "xl/workbook.xml",
};

// The standard antivirus test string, assembled so this file is not itself flagged.
const EICAR = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"].join("");

const MAX_ZIP_ENTRIES = 2000;
const MAX_ZIP_TOTAL = 250 * 1024 * 1024;
const MAX_ZIP_RATIO = 250;

function clamScan(data: Buffer): Promise<"clean" | "infected" | "error"> {
  return new Promise((resolve) => {
    const proc = spawn("clamdscan", ["--no-summary", "--stream", "-"], { stdio: ["pipe", "ignore", "ignore"] });
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      resolve("error");
    }, 60_000);
    proc.on("error", () => {
      clearTimeout(timer);
      resolve("error");
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0 ? "clean" : code === 1 ? "infected" : "error");
    });
    proc.stdin.end(data);
  });
}

/**
 * File validation and malware screening, run before anything is stored.
 * Built-in checks: extension allow-list, size, real file signature, macro
 * and executable content in Office files, active content in PDFs, archive
 * bombs and the EICAR test signature. ClamAV can be enabled in addition.
 */
export async function validateUpload(filename: string, data: Buffer): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const config = kbConfig();
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  const kind = EXTENSIONS[ext];

  if (!kind) return { ok: false, errors: ["Unsupported file type. Allowed: PDF, DOCX, PPTX, XLSX, TXT, MD."], warnings };
  if (data.length === 0) return { ok: false, errors: ["The file is empty."], warnings };
  if (data.length > config.limits.maxUploadBytes) {
    return { ok: false, errors: [`The file exceeds the ${Math.round(config.limits.maxUploadBytes / 1048576)} MB limit.`], warnings };
  }
  if (data.includes(EICAR)) errors.push("Malware signature detected (EICAR test file).");

  if (kind === "pdf") {
    if (!data.subarray(0, 1024).toString("latin1").includes("%PDF-")) errors.push("The file is not a valid PDF.");
    const text = data.toString("latin1");
    if (/\/Encrypt\b/.test(text)) errors.push("Password-protected PDFs are not supported.");
    if (/\/(JavaScript|JS)\b/.test(text)) errors.push("The PDF contains JavaScript and was rejected.");
    if (/\/Launch\b/.test(text)) errors.push("The PDF contains a launch action and was rejected.");
    if (/\/EmbeddedFiles?\b/.test(text)) warnings.push("The PDF contains embedded files; they were not extracted.");
  } else if (kind === "docx" || kind === "pptx" || kind === "xlsx") {
    if (data.readUInt32LE(0) !== 0x04034b50) {
      errors.push("The file is not a valid Office document.");
    } else {
      try {
        const entries = listZip(data);
        const names = entries.map((e) => e.name);
        const total = entries.reduce((s, e) => s + e.uncompressedSize, 0);
        if (!names.includes("[Content_Types].xml") || !names.includes(OOXML_MAIN[kind])) {
          errors.push(`The file is not a valid ${kind.toUpperCase()} document.`);
        }
        if (entries.length > MAX_ZIP_ENTRIES || total > MAX_ZIP_TOTAL) errors.push("The document is too large to process safely.");
        if (entries.some((e) => e.compressedSize > 0 && e.uncompressedSize / e.compressedSize > MAX_ZIP_RATIO && e.uncompressedSize > 1_000_000)) {
          errors.push("The document has an abnormal compression ratio and was rejected.");
        }
        if (names.some((n) => /vbaProject\.bin$/i.test(n))) errors.push("Documents with macros are not accepted.");
        if (names.some((n) => /\.(exe|dll|bat|cmd|com|js|vbs|ps1|scr|jar|msi)$/i.test(n))) errors.push("The document contains executable content.");
        const embedded = names.filter((n) => /\/(embeddings|activeX)\/./i.test(n) || /oleObject/i.test(n));
        const chartData = embedded.length ? chartWorkbooks(data) : new Set<string>();
        if (embedded.some((n) => !chartData.has(n))) {
          warnings.push("Embedded objects were found; they were not extracted.");
        }
      } catch (err) {
        errors.push(`The document could not be read: ${(err as Error).message}`);
      }
    }
  } else {
    if (data.includes(0)) errors.push("The text file contains binary data.");
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch {
      errors.push("Text files must be UTF-8 encoded.");
    }
  }

  if (!errors.length && config.malwareScanner === "clamav") {
    const result = await clamScan(data);
    if (result === "infected") errors.push("The malware scanner flagged this file.");
    if (result === "error") errors.push("The malware scanner is unavailable, so the file was not accepted.");
  }

  return { ok: errors.length === 0, kind, errors, warnings };
}
