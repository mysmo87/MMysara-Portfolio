import { isStaticDeployment } from "@/lib/deployment";

/**
 * Personal branding. Edit here to change names, titles and headline copy
 * across the whole site.
 */
export const brand = {
  name: "Mohamed Mysara",
  monogram: "MM",
  title: "Law Enforcement Intelligence & AI Strategy Advisor",
  positioning: "Independent Strategic Advisory",
  headline: { lead: "Intelligence.", accent: "Reimagined." },
  tagline: "From Vision to Operational Impact.",
  metaDescription:
    "Independent strategic advisory in law enforcement intelligence, artificial intelligence and public safety transformation.",
  /**
   * Shows "Draft for approval" labels on unapproved content. Preview wording:
   * shown on staging, hidden on the public static site (GitHub Pages).
   */
  showDraftLabels: !isStaticDeployment,
} as const;

export const homeCards = [
  {
    number: "01",
    title: "Solution Portfolio",
    description: "Explore practical, high-impact intelligence solutions.",
    href: "/solutions",
    icon: "stack" as const,
  },
  {
    number: "02",
    title: "Technology Ecosystem",
    description:
      "Discover the technologies and delivery capabilities that enable impact.",
    href: "/ecosystem",
    icon: "nodes" as const,
  },
];
