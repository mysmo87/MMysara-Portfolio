"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { DomainExperience, DomainTab } from "@/content/domain-experience";
import { announceAdvisorPage } from "@/lib/advisor-types";
import { SolutionCard, type SolutionSummary } from "@/components/solutions/SolutionCard";
import { Icon } from "@/components/ui/Icon";
import { ArchitectureFlow } from "./ArchitectureFlow";

const TABS: { id: DomainTab; label: string; number: string }[] = [
  { id: "challenges", label: "Mission Challenges", number: "01" },
  { id: "solutions", label: "Solutions", number: "02" },
  { id: "architecture", label: "Interactive Architecture", number: "03" },
  { id: "global-practice", label: "Global Practice", number: "04" },
  { id: "outlook", label: "Outlook", number: "05" },
];

type Kind = "context" | "proposed" | "illustrative" | "external" | "indicative";
const KIND_LABEL: Record<Kind, string> = {
  context: "Context",
  proposed: "Proposed capabilities",
  illustrative: "Illustrative scenario",
  external: "Published by others",
  indicative: "Indicative advisory outlook",
};

export function KindTag({ kind }: { kind: Kind }) {
  return <span className="meta rounded-full border border-line px-2.5 py-1 text-silver">{KIND_LABEL[kind]}</span>;
}

function Lead({ kind, children }: { kind: Kind; children: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p className="max-w-3xl text-[15px] leading-relaxed text-silver">{children}</p>
      <KindTag kind={kind} />
    </div>
  );
}

export function DomainTabs({
  experience,
  domainName,
  solutions,
}: {
  experience: DomainExperience;
  domainName: string;
  solutions: SolutionSummary[];
}) {
  const [active, setActive] = useState<DomainTab>("challenges");
  const reduce = useReducedMotion();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const solutionNames = Object.fromEntries(solutions.map((s) => [s.slug, s.name]));

  // Deep links such as #architecture open the matching tab.
  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (TABS.some((t) => t.id === hash)) setActive(hash as DomainTab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  // Lets the AI Advisor know which part of the page the visitor is reading.
  useEffect(() => {
    announceAdvisorPage({ domain: experience.id, tab: active });
  }, [experience.id, active]);

  const select = (id: DomainTab, focus = false) => {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
    if (focus) tabRefs.current[id]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((t) => t.id === active);
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    select(TABS[next].id, true);
  };

  const panels: Record<DomainTab, ReactNode> = {
    challenges: (
      <>
        <Lead kind="context">The pressures this domain faces today, in plain terms.</Lead>
        <div className="grid gap-4 md:grid-cols-2">
          {experience.challenges.map((c, i) => (
            <div key={c.title} className="rounded-2xl border border-line bg-navy/25 p-6">
              <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-display text-xl font-medium text-ivory">{c.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-silver">{c.body}</p>
            </div>
          ))}
        </div>
      </>
    ),
    solutions: (
      <>
        <Lead kind="proposed">
          {solutions.length} proposed solution{solutions.length === 1 ? "" : "s"} for {domainName}. Each page describes the challenge, the
          capability, how it works and how it could be implemented.
        </Lead>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {solutions.map((s) => (
            <SolutionCard key={s.slug} solution={s} />
          ))}
        </div>
      </>
    ),
    architecture: (
      <>
        <Lead kind="illustrative">{experience.architecture.summary}</Lead>
        <ArchitectureFlow architecture={experience.architecture} solutionNames={solutionNames} />
      </>
    ),
    "global-practice": (
      <>
        <Lead kind="external">
          Public programmes and reports published by international bodies and agencies. They are external examples, not the site owner&apos;s
          work, and no involvement or partnership is implied.
        </Lead>
        <div className="grid gap-5 lg:grid-cols-2">
          {experience.examples.map((e) => (
            <article key={e.title} className="flex flex-col rounded-2xl border border-line bg-navy/25 p-6">
              <p className="meta">{e.publisher}</p>
              <h3 className="mt-2 font-display text-xl font-medium text-ivory">{e.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-silver">{e.summary}</p>
              <div className="mt-5 border-t border-line pt-4">
                <p className="kicker mb-2">Why it matters</p>
                <p className="text-[15px] leading-relaxed text-ivory/90">{e.relevance}</p>
              </div>
              {e.solutions.length > 0 && (
                <p className="mt-4 flex flex-wrap gap-2">
                  {e.solutions.map((slug) => (
                    <Link
                      key={slug}
                      href={`/solutions/${slug}`}
                      className="rounded-full border border-line px-3 py-1 text-[12px] text-silver transition-colors hover:border-gold/50 hover:text-ivory"
                    >
                      {solutionNames[slug] ?? slug}
                    </Link>
                  ))}
                </p>
              )}
              <a
                href={e.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto flex items-center gap-2 pt-5 text-[13px] text-gold underline-offset-4 hover:underline"
              >
                Source: {e.source.publisher}, {e.source.published}
                <Icon name="arrow-up-right" size={14} />
                <span className="sr-only">(opens the publisher&apos;s page in a new tab)</span>
              </a>
            </article>
          ))}
        </div>
      </>
    ),
    outlook: (
      <>
        <Lead kind="indicative">
          How capability could mature over time. An advisory view to support planning, not a forecast or a commitment.
        </Lead>
        <ol className="grid gap-4 md:grid-cols-3">
          {experience.outlook.map((o, i) => (
            <li key={o.id} className="relative rounded-2xl border border-line bg-navy/25 p-6">
              <span aria-hidden="true" className="absolute left-6 right-6 top-0 h-px bg-gradient-to-r from-gold/70 to-transparent" style={{ opacity: 1 - i * 0.25 }} />
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
                {o.timeframe}
              </p>
              <h3 className="mt-2 font-display text-2xl font-medium text-ivory">{o.label}</h3>
              <ul className="mt-4 space-y-2.5">
                {o.items.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-silver">
                    <span aria-hidden="true" className="mt-[0.7em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </>
    ),
  };

  return (
    <div>
      <div role="tablist" aria-label={`${domainName} sections`} onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const selected = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(t.id)}
              className={`relative flex shrink-0 items-center gap-3 px-4 py-4 text-left transition-colors md:px-6 ${selected ? "text-ivory" : "text-muted hover:text-silver"}`}
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-gold/80">{t.number}</span>
              <span className="text-sm md:text-[15px]">{t.label}</span>
              {selected && (
                <motion.span
                  layoutId="domain-tab-underline"
                  className="absolute inset-x-0 -bottom-px h-px bg-gold"
                  transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          id={`panel-${active}`}
          role="tabpanel"
          aria-labelledby={`tab-${active}`}
          tabIndex={0}
          className="pt-10 focus-visible:outline-none"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {panels[active]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
