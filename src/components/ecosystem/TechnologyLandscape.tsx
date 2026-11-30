"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Technology, TechnologyLayer } from "@/content/types";
import { Icon } from "@/components/ui/Icon";

interface Props {
  layers: TechnologyLayer[];
  technologies: Technology[];
  solutionNames: Record<string, string>;
  disclaimer: string;
}

function TechMark({ tech }: { tech: Technology }) {
  // Typographic mark by default; vendor logos only when explicitly permitted.
  return <span className="tracking-[0.02em]">{tech.name}</span>;
}

export function TechnologyLandscape({ layers, technologies, solutionNames, disclaimer }: Props) {
  const reduce = useReducedMotion();
  const [hoverLayer, setHoverLayer] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Deep links such as /ecosystem?technology=nvidia preselect a technology.
  useEffect(() => {
    const fromUrl = () =>
      setSelectedId(new URLSearchParams(window.location.search).get("technology"));
    fromUrl();
    window.addEventListener("popstate", fromUrl);
    return () => window.removeEventListener("popstate", fromUrl);
  }, []);

  const selected = technologies.find((t) => t.id === selectedId) ?? null;
  const selectedLayer = layers.find((l) => l.id === selected?.layer) ?? null;

  const select = (id: string | null) => {
    setSelectedId(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("technology", id);
    else url.searchParams.delete("technology");
    window.history.replaceState(null, "", url);
  };

  const relevant =
    selected && selected.relevantSolutions !== "all"
      ? selected.relevantSolutions.filter((slug) => solutionNames[slug])
      : [];

  return (
    <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
      {/* Layered architecture */}
      <div className="relative">
        <div aria-hidden="true" className="absolute bottom-6 left-[23px] top-6 w-px bg-gradient-to-b from-gold/60 via-gold/25 to-gold/60" />
        <ol className="space-y-3">
          {layers.map((layer) => {
            const techs = technologies.filter((t) => t.layer === layer.id);
            const isSelectedLayer = selected?.layer === layer.id;
            const isHover = hoverLayer === layer.id;
            return (
              <li
                key={layer.id}
                onMouseEnter={() => setHoverLayer(layer.id)}
                onMouseLeave={() => setHoverLayer(null)}
                className="relative flex gap-5"
              >
                <span
                  aria-hidden="true"
                  className={`relative z-10 mt-5 flex h-[13px] w-[13px] shrink-0 translate-x-[17px] rotate-45 border transition-colors duration-500 ${
                    isSelectedLayer ? "border-gold bg-gold" : isHover ? "border-gold bg-midnight" : "border-gold/50 bg-midnight"
                  }`}
                />
                <div
                  className={`ml-4 flex-1 rounded-xl border transition-colors duration-500 ${
                    isSelectedLayer
                      ? "border-gold/50 bg-gold/[0.05]"
                      : isHover
                        ? "border-silver/30 bg-navy/40"
                        : "border-line bg-navy/20"
                  }`}
                >
                  <div className="flex flex-col gap-1 border-b border-line px-5 py-3 md:flex-row md:items-baseline md:justify-between">
                    <h3 className="flex items-baseline gap-3">
                      <span className="font-mono text-[11px] tracking-[0.2em] text-gold">L{layer.number}</span>
                      <span className="text-[15px] text-ivory">{layer.name}</span>
                    </h3>
                    <p className="text-xs text-muted md:max-w-[46%] md:text-right">{layer.role}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 px-5 py-4">
                    {techs.map((t) => {
                      const active = t.id === selected?.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => select(active ? null : t.id)}
                          className={`rounded-full border px-3.5 py-2 text-sm transition-colors duration-300 ${
                            active
                              ? "border-gold bg-gold/[0.12] text-ivory"
                              : "border-line text-silver hover:border-gold/50 hover:text-ivory"
                          }`}
                        >
                          <TechMark tech={t} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Detail panel */}
      <aside className="lg:sticky lg:top-[calc(var(--chrome-h)+24px)] lg:self-start" aria-live="polite">
        <div className="glass rounded-2xl border border-gold/20 p-6 md:p-8">
          <AnimatePresence mode="wait" initial={false}>
            {selected && selectedLayer ? (
              <motion.div
                key={selected.id}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="kicker">
                    Layer {selectedLayer.number} · {selectedLayer.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => select(null)}
                    className="text-muted transition-colors hover:text-gold"
                    aria-label="Close technology details"
                  >
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <h2 className="mt-4 font-display text-4xl font-medium text-ivory">{selected.name}</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-silver">{selected.summary}</p>

                {/* Position indicator */}
                <div className="mt-6 flex items-center gap-3">
                  <div className="flex flex-col-reverse gap-1" aria-hidden="true">
                    {[...layers].reverse().map((l) => (
                      <span key={l.id} className={`h-1 w-10 ${l.id === selected.layer ? "bg-gold" : "bg-line"}`} />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-silver">
                    <span className="meta block text-gold/80">Position in the architecture</span>
                    {selected.position}
                  </p>
                </div>

                <h3 className="kicker mt-8 mb-3">Primary capabilities</h3>
                <ul className="space-y-2">
                  {selected.capabilities.map((c) => (
                    <li key={c} className="flex gap-3 text-sm leading-relaxed text-silver">
                      <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                      {c}
                    </li>
                  ))}
                </ul>

                <h3 className="kicker mt-8 mb-3">Relevant intelligence solutions</h3>
                {selected.relevantSolutions === "all" ? (
                  <p className="text-sm text-silver">Foundational to every solution in the portfolio.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {relevant.map((slug) => (
                      <li key={slug}>
                        <Link
                          href={`/solutions/${slug}`}
                          className="inline-block rounded-full border border-line px-2.5 py-1.5 text-xs text-silver transition-colors hover:border-gold/50 hover:text-ivory"
                        >
                          {solutionNames[slug]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <h3 className="kicker mt-8 mb-3">Potential integration opportunities</h3>
                <ul className="space-y-2">
                  {selected.integration.map((c) => (
                    <li key={c} className="flex gap-3 text-sm leading-relaxed text-silver">
                      <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                      {c}
                    </li>
                  ))}
                </ul>
                {!selected.verified && (
                  <p className="mt-8 text-[11px] leading-relaxed text-muted">
                    Based on publicly available product information. To be verified against current
                    vendor documentation before publication.
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="overview"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p className="kicker">Architecture overview</p>
                <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ivory">
                  Six layers. <span className="text-gold-gradient">One architecture.</span>
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-silver">
                  Select any technology to see its primary capabilities, its position in the
                  architecture, the intelligence solutions it can support and potential integration
                  opportunities.
                </p>
                <p className="mt-4 text-[15px] leading-relaxed text-silver">
                  Technology choices follow the mission and the target architecture. Every layer can be
                  served by alternative technologies.
                </p>
                <div className="mt-8 flex items-center gap-3 text-sm text-muted">
                  <Icon name="layers" size={18} className="text-gold" />
                  {technologies.length} technologies across {layers.length} layers
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">{disclaimer}</p>
      </aside>
    </div>
  );
}
