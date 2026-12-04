import type { ContentStatus, DomainId } from "../types";

/**
 * Domain experience content model: one five-tab page per operational domain
 * (challenges, solutions, interactive architecture, global practice,
 * outlook). Every figure and external example carries its source.
 *
 * Content types are always shown to visitors:
 * - "proposed": an advisory capability or approach (the site owner's)
 * - "external": a public programme or report published by another body
 * - "illustrative": a scenario that explains how the pieces fit together
 * - "indicative": an advisory outlook, not a forecast or commitment
 */

export interface Source {
  publisher: string;
  title: string;
  url: string;
  /** Publication or last-updated date as shown by the publisher. */
  published: string;
  /** Date the figure or statement was checked on the publisher's page (YYYY-MM-DD). */
  checked: string;
}

/** A verified third-party figure shown in the domain hero (0 to 3 per domain). */
export interface SourcedFigure {
  value: string;
  label: string;
  source: Source;
}

export interface Challenge {
  title: string;
  body: string;
}

/** Columns of the architecture diagram, left to right, plus a governance band. */
export type ArchLane = "sources" | "integration" | "platform" | "analytics" | "operations" | "governance";

export interface ArchNode {
  id: string;
  label: string;
  lane: ArchLane;
  detail: string;
  /** Solutions (slugs) this component mainly serves. */
  solutions?: string[];
}

export interface ArchFlow {
  from: string;
  to: string;
}

export interface ArchStep {
  title: string;
  body: string;
  nodes: string[];
  /** Flows highlighted in this step, as "from>to". */
  flows: string[];
}

export interface Architecture {
  title: string;
  summary: string;
  nodes: ArchNode[];
  flows: ArchFlow[];
  steps: ArchStep[];
}

export interface GlobalExample {
  title: string;
  publisher: string;
  summary: string;
  /** Why it matters for this domain, in the site owner's words. */
  relevance: string;
  solutions: string[];
  source: Source;
}

export interface OutlookHorizon {
  id: "now" | "next" | "later";
  label: string;
  timeframe: string;
  items: string[];
}

export interface DomainPhoto {
  src: string;
  alt: string;
  /** `changes` notes edits made to the original (required by CC BY licences when modified). */
  credit: { author: string; license: string; licenseUrl: string; page: string; changes?: string };
}

export interface DomainExperience {
  id: DomainId;
  status: ContentStatus;
  headline: string;
  overview: string;
  figures: SourcedFigure[];
  challenges: Challenge[];
  architecture: Architecture;
  examples: GlobalExample[];
  outlook: OutlookHorizon[];
  photo?: DomainPhoto;
}
