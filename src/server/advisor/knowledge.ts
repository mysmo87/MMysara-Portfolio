import { advisorFaq } from "@/content/advisor-faq";
import { brand } from "@/content/brand";
import { domainExperiences } from "@/content/domain-experience";
import { deliveryNetworkNote, deliveryRegions } from "@/content/delivery-network";
import { domainById, domains } from "@/content/domains";
import { methodology, methodologyStatus } from "@/content/methodology";
import { solutions } from "@/content/solutions";
import { layers, technologies, technologyDisclaimer } from "@/content/technologies";
import type { ContentStatus } from "@/content/types";
import { vision } from "@/content/vision";

/**
 * Builds the AI Advisor knowledge base from the site's content files.
 *
 * Only content with status "approved" is included, unless draft knowledge is
 * explicitly enabled for internal review. Nothing outside these files is ever
 * given to the model, so confidential information cannot reach it unless it
 * is added to the content files, which must never happen.
 */

export type KnowledgeKind = "profile" | "solution" | "domain" | "technology" | "region" | "methodology" | "vision" | "faq";

export interface KnowledgeDocument {
  id: string;
  kind: KnowledgeKind;
  title: string;
  status: ContentStatus;
  body: string;
}

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

export function allKnowledgeDocuments(): KnowledgeDocument[] {
  const docs: KnowledgeDocument[] = [];

  docs.push({
    id: "profile",
    kind: "profile",
    title: brand.name,
    // Branding is maintained in brand.ts and is treated as approved.
    status: "approved",
    body: [
      `${brand.name}: ${brand.title}.`,
      `Positioning: ${brand.positioning}. Independent strategic advisory, not a consulting company.`,
      `Headline: ${brand.headline.lead} ${brand.headline.accent} ${brand.tagline}`,
    ].join("\n"),
  });

  for (const d of domains) {
    docs.push({
      id: `domain:${d.id}`,
      kind: "domain",
      title: `Domain ${d.number}: ${d.name}`,
      status: "approved",
      body: `${d.summary}\nSolutions: ${solutions
        .filter((s) => s.domain === d.id)
        .map((s) => s.name)
        .join("; ")}`,
    });
  }

  for (const s of solutions) {
    const domain = domainById(s.domain);
    docs.push({
      id: `solution:${s.slug}`,
      kind: "solution",
      title: s.name,
      status: s.status,
      body: [
        `Domain: ${domain.name}`,
        `Basis: ${s.basis === "proposed" ? "proposed advisory capability and potential implementation approach (not a product, not a completed engagement)" : "demonstrated experience"}`,
        `Value statement: ${s.valueStatement}`,
        `Operational challenge: ${s.overview.challenge}`,
        `Proposed capability: ${s.overview.capability}`,
        `Expected value:\n${list(s.overview.value)}`,
        `Data sources:\n${list(s.underTheHood.dataSources)}`,
        `Analytical techniques:\n${list(s.underTheHood.analyticalTechniques)}`,
        `AI and machine learning:\n${list(s.underTheHood.aiCapabilities)}`,
        `Architecture:\n${list(s.underTheHood.architecture)}`,
        `Integration considerations:\n${list(s.underTheHood.integration)}`,
        `Implementation approach:\n${list(s.blueprint.approach)}`,
        `Required capabilities:\n${list(s.blueprint.requiredCapabilities)}`,
        `Governance:\n${list(s.blueprint.governance)}`,
        `Human oversight: ${s.blueprint.humanOversight}`,
      ].join("\n"),
    });
  }

  for (const t of technologies) {
    const layer = layers.find((l) => l.id === t.layer);
    const relevant =
      t.relevantSolutions === "all"
        ? "Foundational to all portfolio solutions"
        : solutions
            .filter((s) => (t.relevantSolutions as string[]).includes(s.slug))
            .map((s) => s.name)
            .join("; ");
    docs.push({
      id: `technology:${t.id}`,
      kind: "technology",
      title: t.name,
      status: t.status,
      body: [
        `Layer: ${layer?.number} ${layer?.name}`,
        `Summary: ${t.summary}`,
        `Primary capabilities:\n${list(t.capabilities)}`,
        `Position in the architecture: ${t.position}`,
        `Integration opportunities:\n${list(t.integration)}`,
        `Relevant solutions: ${relevant}`,
        `Note: ${technologyDisclaimer}`,
      ].join("\n"),
    });
  }

  for (const r of deliveryRegions) {
    docs.push({
      id: `region:${r.id}`,
      kind: "region",
      title: r.name,
      status: r.status,
      body: [`Summary: ${r.summary}`, `Potential capabilities:\n${list(r.capabilities)}`, `Note: ${deliveryNetworkNote}`].join("\n"),
    });
  }

  // Domain pages: challenges, architecture, external examples (labelled as
  // such), outlook and sourced figures. Draft until approved, like the rest.
  for (const e of domainExperiences) {
    const d = domainById(e.id);
    docs.push({
      id: `domain-page:${e.id}`,
      kind: "domain",
      title: `${d.name}: domain page`,
      status: e.status,
      body: [
        `Headline: ${e.headline}`,
        `Overview: ${e.overview}`,
        `Context figures (third-party, with sources; not the site owner's work):\n${list(e.figures.map((f) => `${f.value} ${f.label} (${f.source.publisher}, ${f.source.published})`))}`,
        `Mission challenges:\n${list(e.challenges.map((c) => `${c.title}: ${c.body}`))}`,
        `Illustrative architecture (vendor-neutral): ${e.architecture.summary}\n${list(e.architecture.steps.map((s, i) => `Step ${i + 1}, ${s.title}: ${s.body}`))}`,
        `Global practice (published by other organizations; external examples, no involvement or partnership implied):\n${list(e.examples.map((x) => `${x.title} (${x.publisher}): ${x.summary}`))}`,
        `Indicative outlook (advisory view, not a forecast or commitment):\n${list(e.outlook.map((o) => `${o.label} (${o.timeframe}): ${o.items.join("; ")}`))}`,
      ].join("\n"),
    });
  }

  docs.push({
    id: "methodology",
    kind: "methodology",
    title: "Execution Strategy (draft methodology)",
    status: methodologyStatus,
    body: methodology
      .map((m) => `${m.number}. ${m.title}: ${m.summary}\nFocus:\n${list(m.focus)}\nOutputs:\n${list(m.outputs)}`)
      .join("\n\n"),
  });

  docs.push({
    id: "vision",
    kind: "vision",
    title: "My Vision",
    status: vision.status,
    body: [`Statement: ${vision.statement}`, ...vision.principles.map((p) => `${p.title}: ${p.text}`)].join("\n"),
  });

  for (const f of advisorFaq) {
    docs.push({ id: f.id, kind: "faq", title: f.question, status: f.status, body: f.answer });
  }

  return docs;
}

export function knowledgeBase(includeDraft: boolean) {
  const all = allKnowledgeDocuments();
  const usable = all.filter((d) => d.status === "approved" || includeDraft);
  // Only structural documents (profile, domains) present means nothing
  // substantive has been approved yet.
  const substantive = usable.filter((d) => d.kind !== "profile" && d.kind !== "domain");
  return {
    documents: usable,
    substantiveCount: substantive.length,
    totalCount: all.length,
    approvedCount: all.filter((d) => d.status === "approved").length,
  };
}

const escape = (s: string) => s.replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function renderKnowledge(docs: KnowledgeDocument[]): string {
  return docs
    .map((d) => `<document id="${d.id}" kind="${d.kind}" title="${escape(d.title)}">\n${escape(d.body)}\n</document>`)
    .join("\n\n");
}
