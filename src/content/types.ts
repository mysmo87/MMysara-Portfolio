/**
 * Content model for the advisory website.
 *
 * Every piece of public content carries a `status`. Only content marked
 * "approved" is used by the AI Advisor (unless draft knowledge is explicitly
 * enabled for internal review), and draft content is labeled on the site.
 */

export type ContentStatus = "draft" | "approved";

/**
 * "proposed": an advisory capability and potential implementation approach.
 * "demonstrated": experience that has been verified and approved for publication.
 */
export type CapabilityBasis = "proposed" | "demonstrated";

export type DomainId =
  | "policing"
  | "traffic"
  | "borders"
  | "justice"
  | "integrity"
  | "crisis";

export interface Domain {
  id: DomainId;
  number: string;
  name: string;
  shortName: string;
  summary: string;
  accent: "red" | "blue" | "gold";
}

export type VisualMotif =
  | "case-network"
  | "evidence-timeline"
  | "protective-shield"
  | "transaction-flow"
  | "spectra"
  | "road-risk"
  | "readiness-dial"
  | "ghost-grid"
  | "gate-lanes"
  | "flow-streams"
  | "search-rings"
  | "twin-wireframe"
  | "duration-bars"
  | "wellbeing-curve"
  | "relationship-triangle"
  | "knowledge-pages"
  | "flood-contours";

export interface SolutionVisual {
  motif: VisualMotif;
  /**
   * Optional licensed photograph in /public (for example
   * "/images/solutions/digital-forensics.jpg"). When empty, the art-directed
   * vector plate for the motif is shown.
   */
  image?: string;
  imageAlt?: string;
}

export interface Solution {
  slug: string;
  number: number;
  domain: DomainId;
  name: string;
  valueStatement: string;
  status: ContentStatus;
  basis: CapabilityBasis;
  visual: SolutionVisual;
  overview: {
    challenge: string;
    capability: string;
    value: string[];
  };
  underTheHood: {
    dataSources: string[];
    analyticalTechniques: string[];
    aiCapabilities: string[];
    architecture: string[];
    integration: string[];
  };
  blueprint: {
    approach: string[];
    requiredCapabilities: string[];
    governance: string[];
    humanOversight: string;
  };
  advisorPrompts: string[];
}

export type LayerId = "L01" | "L02" | "L03" | "L04" | "L05" | "L06";

export interface TechnologyLayer {
  id: LayerId;
  number: string;
  name: string;
  role: string;
}

export interface Technology {
  id: string;
  name: string;
  layer: LayerId;
  summary: string;
  capabilities: string[];
  position: string;
  integration: string[];
  /** Solution slugs, or "all" for foundational technologies. */
  relevantSolutions: string[] | "all";
  /**
   * Optional logo path in /public. Leave empty unless the vendor's brand
   * guidelines permit this use. A typographic mark is shown otherwise.
   */
  logo?: string;
  /** False until descriptions are checked against current vendor material. */
  verified: boolean;
  status: ContentStatus;
}

export interface DeliveryRegion {
  id: string;
  name: string;
  shortName: string;
  summary: string;
  capabilities: string[];
  /** ISO 3166-1 numeric country codes used to shade the map. */
  countries: string[];
  /** Label position on the 1000 x 364 map canvas. */
  label: { x: number; y: number };
  /** Optional map-canvas bounds; dots outside are not shaded (e.g. overseas territories). */
  bounds?: { minX?: number; maxX?: number; minY?: number; maxY?: number };
  status: ContentStatus;
}

export interface MethodologyStage {
  number: string;
  title: string;
  summary: string;
  focus: string[];
  outputs: string[];
}

export interface NewsSource {
  id: string;
  publisher: string;
  url: string;
  category: NewsCategory;
  enabled: boolean;
  /**
   * Optional keywords. When present, only items whose title contains at
   * least one keyword (case-insensitive) are shown from this source.
   */
  keywords?: string[];
  /** Notes on feed terms and permission checks. */
  permissionNote: string;
}

export type NewsCategory =
  | "Law Enforcement"
  | "Artificial Intelligence"
  | "Digital Forensics"
  | "Criminal Intelligence"
  | "Border Security"
  | "Cybercrime"
  | "Financial Crime"
  | "Public Safety"
  | "Emergency Management"
  | "Government Technology";

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  status: ContentStatus;
}
