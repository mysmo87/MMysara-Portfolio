import { features, type FeatureId } from "@/content/features";

export interface NavItem {
  number: string;
  label: string;
  href: string;
  description: string;
  /** Shown only while this feature switch is on (see features.ts). */
  feature?: FeatureId;
}

/** Every menu destination, in order, including ones a feature switch hides. */
export const navigation: NavItem[] = [
  { number: "01", label: "Home", href: "/", description: "Return to the beginning" },
  { number: "02", label: "My Vision", href: "/vision", description: "The advisory philosophy" },
  { number: "03", label: "Operational Domains", href: "/domains", description: "Challenges, architectures and global practice" },
  { number: "04", label: "Solution Portfolio", href: "/solutions", description: "17 solutions across six domains" },
  { number: "05", label: "Technology Ecosystem", href: "/ecosystem", description: "A vendor-agnostic, layered landscape" },
  { number: "06", label: "Global Delivery Network", href: "/ecosystem/delivery-network", description: "Potential delivery coverage" },
  { number: "07", label: "Execution Strategy", href: "/execution-strategy", description: "From mission to measurable impact", feature: "executionStrategy" },
  { number: "08", label: "Build Your AI Strategy", href: "/build-your-strategy", description: "Explore your starting point", feature: "strategyBuilder" },
  { number: "09", label: "Ask My AI Advisor", href: "/advisor", description: "A grounded conversation", feature: "aiAdvisor" },
  { number: "10", label: "Get in Touch", href: "/contact", description: "Start a conversation" },
];

/**
 * The destinations visitors see: items whose feature is switched off are left
 * out and the rest are numbered 01, 02, ... in order, so the menu has no gaps.
 */
export function visibleNavigation(enabled: Record<FeatureId, boolean> = features): NavItem[] {
  return navigation
    .filter((item) => !item.feature || enabled[item.feature])
    .map((item, i) => ({ ...item, number: String(i + 1).padStart(2, "0") }));
}
