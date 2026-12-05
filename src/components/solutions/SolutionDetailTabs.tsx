"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Solution } from "@/content/types";
import { AdvisorChat } from "@/components/advisor/AdvisorChat";
import { Icon } from "@/components/ui/Icon";
import { features } from "@/content/features";

const TABS = [
  { id: "business-overview", label: "Business Overview", number: "01" },
  { id: "under-the-hood", label: "Under the Hood", number: "02" },
  { id: "implementation-blueprint", label: "Implementation Blueprint", number: "03" },
  { id: "ask-my-ai-advisor", label: "Ask My AI Advisor", number: "04" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Tabs visitors see: the advisor tab only while the AI Advisor switch is on (features.ts). */
const VISIBLE_TABS = TABS.filter((t) => t.id !== "ask-my-ai-advisor" || features.aiAdvisor);

interface Props {
  solution: Solution;
  technologies: { id: string; name: string; layer: string }[];
  /** Optional page-specific tab labels (tab ids and deep links stay the same). */
  labels?: Partial<Record<TabId, string>>;
  /** Optional page-specific panels; tabs without one use the default content. */
  panels?: Partial<Record<TabId, ReactNode>>;
}

function Block({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`border-t border-line pt-5 ${className}`}>
      <h3 className="kicker mb-4">{title}</h3>
      {children}
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-silver">
          <span aria-hidden="true" className="mt-[0.7em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function SolutionDetailTabs({ solution, technologies, labels, panels: customPanels }: Props) {
  const [active, setActive] = useState<TabId>("business-overview");
  const reduce = useReducedMotion();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Deep links such as #under-the-hood open the matching section.
  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (VISIBLE_TABS.some((t) => t.id === hash)) setActive(hash as TabId);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const select = (id: TabId, focus = false) => {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
    if (focus) tabRefs.current[id]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const index = VISIBLE_TABS.findIndex((t) => t.id === active);
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % VISIBLE_TABS.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + VISIBLE_TABS.length) % VISIBLE_TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = VISIBLE_TABS.length - 1;
    else return;
    e.preventDefault();
    select(VISIBLE_TABS[next].id, true);
  };

  const { overview, underTheHood: hood, blueprint } = solution;

  const panels: Record<TabId, ReactNode> = {
    "business-overview": (
      <div className="grid gap-10 lg:grid-cols-3">
        <Block title="The operational challenge">
          <p className="text-[15px] leading-relaxed text-silver">{overview.challenge}</p>
        </Block>
        <Block title="The proposed intelligence capability">
          <p className="text-[15px] leading-relaxed text-silver">{overview.capability}</p>
        </Block>
        <Block title="Expected business and operational value">
          <List items={overview.value} />
        </Block>
      </div>
    ),
    "under-the-hood": (
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-3">
        <Block title="Relevant data sources">
          <List items={hood.dataSources} />
        </Block>
        <Block title="Analytical techniques">
          <List items={hood.analyticalTechniques} />
        </Block>
        <Block title="AI and machine learning">
          <List items={hood.aiCapabilities} />
        </Block>
        <Block title="Technology architecture" className="lg:col-span-2">
          <ol className="space-y-2">
            {hood.architecture.map((layer, i) => (
              <li
                key={layer}
                className="flex items-center gap-4 rounded-lg border border-line bg-navy/30 px-4 py-3 text-[15px] text-silver"
                style={{ marginLeft: `${i * 14}px` }}
              >
                <span className="font-mono text-[10px] tracking-[0.18em] text-gold/80">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {layer}
              </li>
            ))}
          </ol>
        </Block>
        <Block title="Integration considerations">
          <List items={hood.integration} />
        </Block>
        {technologies.length > 0 && (
          <Block title="Potential enabling technologies" className="lg:col-span-3">
            <div className="flex flex-wrap gap-2">
              {technologies.map((t) => (
                <Link
                  key={t.id}
                  href={`/ecosystem?technology=${t.id}`}
                  className="rounded-full border border-line px-3 py-1.5 text-sm text-silver transition-colors hover:border-gold/50 hover:text-ivory"
                >
                  {t.name}
                  <span className="ml-2 font-mono text-[10px] text-muted">{t.layer}</span>
                </Link>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">
              Vendor-agnostic examples of potential choices. No partnership is implied.
            </p>
          </Block>
        )}
      </div>
    ),
    "implementation-blueprint": (
      <div className="space-y-12">
        <Block title="High-level implementation approach">
          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {blueprint.approach.map((step, i) => (
              <li key={step} className="relative rounded-xl border border-line bg-navy/25 p-5">
                <span className="font-mono text-[11px] tracking-[0.2em] text-gold">
                  Step {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-3 text-[15px] leading-relaxed text-ivory/90">{step}</p>
              </li>
            ))}
          </ol>
        </Block>
        <div className="grid gap-10 lg:grid-cols-3">
          <Block title="Required capabilities">
            <List items={blueprint.requiredCapabilities} />
          </Block>
          <Block title="Governance and operational considerations">
            <List items={blueprint.governance} />
          </Block>
          <Block title="Human oversight">
            <div className="flex gap-4 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
              <Icon name="shield" size={26} className="shrink-0 text-gold" />
              <p className="text-[15px] leading-relaxed text-ivory/90">{blueprint.humanOversight}</p>
            </div>
          </Block>
        </div>
      </div>
    ),
    "ask-my-ai-advisor": (
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p className="font-display text-3xl font-medium leading-tight text-ivory">
            Explore <span className="text-gold-gradient">{solution.name}</span> in conversation.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-silver">
            The AI Advisor answers within the context of this solution, using approved information
            only.
          </p>
        </div>
        <div className="glass flex flex-col overflow-hidden rounded-2xl border border-gold/20">
          <AdvisorChat
            variant="embedded"
            context={{ slug: solution.slug, name: solution.name }}
            suggestions={solution.advisorPrompts}
          />
        </div>
      </div>
    ),
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={`${solution.name} sections`}
        onKeyDown={onKeyDown}
        className="flex gap-1 overflow-x-auto border-b border-line"
      >
        {VISIBLE_TABS.map((t) => {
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
              className={`relative flex shrink-0 items-center gap-3 px-4 py-4 text-left transition-colors md:px-6 ${
                selected ? "text-ivory" : "text-muted hover:text-silver"
              }`}
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-gold/80">{t.number}</span>
              <span className="text-sm md:text-[15px]">{labels?.[t.id] ?? t.label}</span>
              {selected && (
                <motion.span
                  layoutId="tab-underline"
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
          {customPanels?.[active] ?? panels[active]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
