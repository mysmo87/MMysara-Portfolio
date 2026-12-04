import { domainExperiences } from "@/content/domain-experience";
import { domainById, domains } from "@/content/domains";
import { solutionBySlug, solutions } from "@/content/solutions";
import type { DomainId } from "@/content/types";
import type { AdvisorAction } from "@/lib/advisor-types";

const MAX_ACTIONS = 4;

const mentions = (text: string, name: string) => text.toLowerCase().includes(name.toLowerCase());

/**
 * Suggested next pages for an answer. Built on the server from content that
 * exists, never from links the model writes: solutions and domains the
 * answer names, plus the relevant sections of the page the visitor is on.
 */
export function buildAdvisorActions(input: { reply: string; domain?: string; tab?: string; solution?: string }): AdvisorAction[] {
  const actions: AdvisorAction[] = [];
  const add = (a: AdvisorAction) => {
    if (actions.length < MAX_ACTIONS && !actions.some((x) => x.href === a.href)) actions.push(a);
  };

  const current = input.domain && domains.some((d) => d.id === input.domain) ? domainById(input.domain as DomainId) : undefined;
  const hasExperience = (id: string) => domainExperiences.some((d) => d.id === id);

  // 1. Solutions the answer names (longest names first to avoid partial matches).
  for (const s of [...solutions].sort((a, b) => b.name.length - a.name.length)) {
    if (s.slug === input.solution) continue;
    if (mentions(input.reply, s.name)) add({ label: `View ${s.name}`, href: `/solutions/${s.slug}` });
  }

  // 2. Sections of the current domain page that fit the conversation.
  if (current && hasExperience(current.id)) {
    if (input.tab !== "architecture") add({ label: `Explore the ${current.shortName} architecture`, href: `/domains/${current.id}#architecture` });
    if (input.tab !== "global-practice") add({ label: `Global practice in ${current.shortName}`, href: `/domains/${current.id}#global-practice` });
  }

  // 3. Other domains the answer names.
  for (const d of domains) {
    if (d.id === current?.id || !hasExperience(d.id)) continue;
    if (mentions(input.reply, d.name) || mentions(input.reply, d.shortName)) add({ label: `Explore ${d.name}`, href: `/domains/${d.id}` });
  }

  // 4. From a solution page, offer its domain.
  const fromSolution = input.solution ? solutionBySlug(input.solution) : undefined;
  if (fromSolution && hasExperience(fromSolution.domain)) {
    const d = domainById(fromSolution.domain);
    add({ label: `Explore ${d.name}`, href: `/domains/${d.id}` });
  }

  return actions;
}
