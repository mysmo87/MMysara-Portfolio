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

/** Where the visitor is on the site: a domain page and its open tab. */
export interface AdvisorPage {
  domain?: string;
  tab?: string;
}

/** A link to a page of the site, built by the server from known content only. */
export interface AdvisorAction {
  label: string;
  href: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** Anonymised knowledge references shown under an answer (never sent back). */
  references?: string[];
  /** Suggested pages to open next (never sent back). */
  actions?: AdvisorAction[];
}

/** Event a page sends to tell the advisor which domain and tab are open. */
export const ADVISOR_PAGE_EVENT = "advisor:context";

/** Announces the open domain and tab, and keeps the latest value for listeners that start later. */
export function announceAdvisorPage(detail: AdvisorPage) {
  (window as Window & { __advisorPage?: AdvisorPage }).__advisorPage = detail;
  window.dispatchEvent(new CustomEvent(ADVISOR_PAGE_EVENT, { detail }));
}

export const lastAdvisorPage = (): AdvisorPage | undefined => (window as Window & { __advisorPage?: AdvisorPage }).__advisorPage;

/** Event used to open the advisor drawer from anywhere on the site. */
export const ADVISOR_OPEN_EVENT = "advisor:open";
export type AdvisorOpenDetail = { context?: AdvisorContext };
