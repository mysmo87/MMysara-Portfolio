export interface AdvisorStatus {
  mode: "live" | "prototype";
  reason: "provider_not_configured" | "no_approved_knowledge" | "static_deployment" | null;
  knowledge: { approved: number; total: number; draftIncluded: boolean; publishedChunks: number };
  limits: { maxMessageChars: number; maxHistory: number };
}

export type AdvisorErrorCode =
  | "invalid_request"
  | "forbidden"
  | "not_configured"
  | "rate_limited"
  | "unavailable";

export interface AdvisorContext {
  slug: string;
  name: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** Anonymised knowledge references shown under an answer (never sent back). */
  references?: string[];
}

/** Event used to open the advisor drawer from anywhere on the site. */
export const ADVISOR_OPEN_EVENT = "advisor:open";
export type AdvisorOpenDetail = { context?: AdvisorContext };
