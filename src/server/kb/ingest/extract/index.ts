import type { Extracted, FileKind } from "../types";
import { extractDocx } from "./docx";
import { extractPdf } from "./pdf";
import { extractPptx } from "./pptx";
import { extractMarkdown, extractText } from "./text";
import { extractXlsx } from "./xlsx";

/** Extracts structured content. Call only after validateUpload() succeeded. */
export async function extract(kind: FileKind, data: Buffer): Promise<Extracted> {
  switch (kind) {
    case "pdf":
      return extractPdf(data);
    case "docx":
      return extractDocx(data);
    case "pptx":
      return extractPptx(data);
    case "xlsx":
      return extractXlsx(data);
    case "md":
      return extractMarkdown(data);
    case "txt":
      return extractText(data);
  }
}
