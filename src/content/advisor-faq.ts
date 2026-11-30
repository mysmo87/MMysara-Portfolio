import type { FaqEntry } from "./types";

/**
 * Frequently asked questions used by the AI Advisor knowledge base.
 * Only entries with status "approved" are used on a public deployment.
 */
export const advisorFaq: FaqEntry[] = [
  {
    id: "faq-nature",
    question: "What is the nature of this advisory?",
    answer:
      "Mohamed Mysara provides independent strategic advisory in law enforcement intelligence, artificial intelligence and public safety transformation. The focus is on turning vision into operational impact, from strategy and opportunity prioritization to architecture and delivery planning.",
    status: "draft",
  },
  {
    id: "faq-products",
    question: "Are the solutions in the portfolio products?",
    answer:
      "No. The portfolio describes advisory capabilities and potential implementation approaches. They are not products owned by Mohamed Mysara, and they are not presented as completed independent engagements.",
    status: "draft",
  },
  {
    id: "faq-vendors",
    question: "Are the listed technology vendors partners?",
    answer:
      "No partnership, reseller agreement, certification, endorsement or contractual relationship is implied. The technology ecosystem is a vendor-agnostic view of potential technology choices. Selection always follows the mission and the target architecture.",
    status: "draft",
  },
  {
    id: "faq-delivery",
    question: "How are engagements delivered in different regions?",
    answer:
      "The Global Delivery Network shows potential delivery coverage across the GCC, Egypt and Africa, India, Singapore and Asia Pacific, and Europe. Engagements are coordinated through Mohamed Mysara. Specific delivery arrangements are defined per engagement, and no resource availability is guaranteed in advance.",
    status: "draft",
  },
  {
    id: "faq-advisor",
    question: "How does the AI Advisor work?",
    answer:
      "The AI Advisor answers questions using only approved information about the portfolio, technologies, methodology and vision. It does not have access to confidential information and will say when a question is outside what it can answer.",
    status: "draft",
  },
  {
    id: "faq-contact",
    question: "How can I start a conversation?",
    answer:
      "Use the Get in Touch page. Every engagement is coordinated personally by Mohamed Mysara.",
    status: "draft",
  },
];
