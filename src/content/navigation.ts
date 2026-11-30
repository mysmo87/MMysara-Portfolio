export interface NavItem {
  number: string;
  label: string;
  href: string;
  description: string;
}

/** Destinations shown in the hamburger menu, in order. */
export const navigation: NavItem[] = [
  { number: "01", label: "Home", href: "/", description: "Return to the beginning" },
  { number: "02", label: "My Vision", href: "/vision", description: "The advisory philosophy" },
  { number: "03", label: "Solution Portfolio", href: "/solutions", description: "17 solutions across six domains" },
  { number: "04", label: "Technology Ecosystem", href: "/ecosystem", description: "A vendor-agnostic, layered landscape" },
  { number: "05", label: "Global Delivery Network", href: "/ecosystem/delivery-network", description: "Potential delivery coverage" },
  { number: "06", label: "Execution Strategy", href: "/execution-strategy", description: "From mission to measurable impact" },
  { number: "07", label: "Build Your AI Strategy", href: "/build-your-strategy", description: "Explore your starting point" },
  { number: "08", label: "Ask My AI Advisor", href: "/advisor", description: "A grounded conversation" },
  { number: "09", label: "Get in Touch", href: "/contact", description: "Start a conversation" },
];
