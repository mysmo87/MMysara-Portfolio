export type FileKind = "pdf" | "docx" | "pptx" | "xlsx" | "txt" | "md";

export type BlockKind = "heading" | "paragraph" | "list" | "table" | "caption" | "notes";

/** A unit of extracted content with its position in the document structure. */
export interface Block {
  kind: BlockKind;
  text: string;
  /** Heading breadcrumb, outermost first. */
  path: string[];
  level?: number;
  page?: number;
}

export type AuxiliaryKind = "header-footer" | "comment" | "hyperlink" | "tracked-change" | "alt-text";

/**
 * Content that is not part of the main body but can identify a customer.
 * It is always scanned for sensitive entities, and never indexed directly.
 */
export interface Auxiliary {
  kind: AuxiliaryKind;
  text: string;
}

export interface Extracted {
  blocks: Block[];
  metadata: Record<string, string>;
  auxiliary: Auxiliary[];
  warnings: string[];
  ocrUsed: boolean;
}
