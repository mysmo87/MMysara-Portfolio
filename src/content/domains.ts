import type { Domain, DomainId } from "./types";

export const domains: Domain[] = [
  {
    id: "policing",
    number: "01",
    name: "Policing & Criminal Intelligence",
    shortName: "Policing",
    summary: "Connecting cases, evidence and entities to support intelligence-led policing.",
    accent: "red",
  },
  {
    id: "traffic",
    number: "02",
    name: "Traffic & Police Operations",
    shortName: "Traffic & Operations",
    summary: "Evidence-based road safety and operational readiness.",
    accent: "red",
  },
  {
    id: "borders",
    number: "03",
    name: "Borders & Immigration",
    shortName: "Borders",
    summary: "Intelligence-led border processing, integrity and capacity planning.",
    accent: "blue",
  },
  {
    id: "justice",
    number: "04",
    name: "Justice & Social Protection",
    shortName: "Justice",
    summary: "Better planning for justice and earlier support for children and families.",
    accent: "gold",
  },
  {
    id: "integrity",
    number: "05",
    name: "Government Integrity & Intelligence",
    shortName: "Integrity",
    summary: "Protecting public resources and making approved knowledge accessible.",
    accent: "gold",
  },
  {
    id: "crisis",
    number: "06",
    name: "Crisis & Emergency Management",
    shortName: "Crisis",
    summary: "Anticipating emerging threats and preparing coordinated response.",
    accent: "blue",
  },
];

export const domainById = (id: DomainId): Domain => {
  const domain = domains.find((d) => d.id === id);
  if (!domain) throw new Error(`Unknown domain: ${id}`);
  return domain;
};
