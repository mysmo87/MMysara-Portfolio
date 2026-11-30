"use client";

import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { domains } from "@/content/domains";
import type { DomainId } from "@/content/types";
import { SolutionCard, type SolutionSummary } from "./SolutionCard";

export function SolutionGrid({ items }: { items: SolutionSummary[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((s) => (
        <li key={s.slug}>
          <SolutionCard solution={s} />
        </li>
      ))}
    </ul>
  );
}

export function SolutionGallery({ items }: { items: SolutionSummary[] }) {
  const params = useSearchParams();
  const reduce = useReducedMotion();

  const requested = params.get("domain");
  const active = domains.some((d) => d.id === requested) ? (requested as DomainId) : null;
  const visible = active ? items.filter((s) => s.domain === active) : items;
  const activeDomain = domains.find((d) => d.id === active);

  const select = (id: DomainId | null) => {
    // window.location keeps the deployment base path; usePathname omits it.
    const path = window.location.pathname;
    const url = id ? `${path}?domain=${id}` : path;
    window.history.replaceState(null, "", url);
  };

  const filterButton = (id: DomainId | null, label: string, count: number, number?: string) => {
    const selected = active === id;
    return (
      <button
        key={id ?? "all"}
        type="button"
        aria-pressed={selected}
        onClick={() => select(id)}
        className={`group flex items-center gap-3 rounded-full border px-4 py-2.5 text-left transition-colors duration-300 ${
          selected
            ? "border-gold/70 bg-gold/[0.08] text-ivory"
            : "border-line text-silver hover:border-gold/40 hover:text-ivory"
        }`}
      >
        {number && <span className="font-mono text-[10px] tracking-[0.18em] text-gold/80">{number}</span>}
        <span className="text-sm">{label}</span>
        <span className="font-mono text-[10px] text-muted">{count}</span>
      </button>
    );
  };

  return (
    <div>
      <div role="group" aria-label="Filter by operational domain" className="flex flex-wrap gap-2.5">
        {filterButton(null, "All solutions", items.length)}
        {domains.map((d) =>
          filterButton(d.id, d.name, items.filter((s) => s.domain === d.id).length, d.number),
        )}
      </div>

      <div className="mt-6 min-h-[3.5rem]" aria-live="polite">
        {activeDomain ? (
          <p className="max-w-2xl text-sm leading-relaxed text-silver">
            <span className="text-ivory">{activeDomain.name}.</span> {activeDomain.summary}
          </p>
        ) : (
          <p className="max-w-2xl text-sm leading-relaxed text-silver">
            Showing all {items.length} solutions across {domains.length} operational domains.
          </p>
        )}
      </div>

      <ul className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((s, i) => (
            <motion.li
              key={s.slug}
              layout={!reduce}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.55, delay: reduce ? 0 : Math.min(i, 8) * 0.04, ease: [0.22, 1, 0.36, 1] }}
            >
              <SolutionCard solution={s} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
