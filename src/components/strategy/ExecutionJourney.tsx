"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import type { MethodologyStage } from "@/content/types";
import { Icon } from "@/components/ui/Icon";

/** Interactive seven-stage journey. Stage content comes from content/methodology.ts. */
export function ExecutionJourney({ stages }: { stages: MethodologyStage[] }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = stages[index];
  const progress = stages.length > 1 ? index / (stages.length - 1) : 1;

  const go = (i: number, focus = false) => {
    const next = Math.max(0, Math.min(stages.length - 1, i));
    setIndex(next);
    if (focus) refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(index + 1, true);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(index - 1, true);
    else if (e.key === "Home") go(0, true);
    else if (e.key === "End") go(stages.length - 1, true);
    else return;
    e.preventDefault();
  };

  return (
    <div>
      {/* Track */}
      <div className="relative">
        <div aria-hidden="true" className="absolute left-0 right-0 top-[22px] hidden h-px bg-line md:block" />
        <motion.div
          aria-hidden="true"
          className="absolute left-0 top-[22px] hidden h-px origin-left bg-gold md:block"
          style={{ width: "100%" }}
          initial={false}
          animate={{ scaleX: progress }}
          transition={reduce ? { duration: 0 } : { duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        <div
          role="tablist"
          aria-label="Execution stages"
          onKeyDown={onKeyDown}
          className="relative grid grid-cols-1 gap-2 md:grid-cols-7 md:gap-0"
        >
          {stages.map((s, i) => {
            const active = i === index;
            const done = i < index;
            return (
              <button
                key={s.number}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="tab"
                type="button"
                id={`stage-tab-${i}`}
                aria-selected={active}
                aria-controls="stage-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => go(i)}
                className="group flex items-center gap-4 text-left md:flex-col md:items-start md:gap-0"
              >
                <span
                  className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border font-mono text-xs transition-colors duration-500 ${
                    active
                      ? "border-gold bg-gold text-midnight"
                      : done
                        ? "border-gold/70 bg-midnight text-gold"
                        : "border-line bg-midnight text-muted group-hover:border-gold/50 group-hover:text-silver"
                  }`}
                >
                  {s.number}
                </span>
                <span
                  className={`text-sm leading-snug transition-colors md:mt-4 md:pr-4 ${
                    active ? "text-ivory" : "text-muted group-hover:text-silver"
                  }`}
                >
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage detail */}
      <div
        id="stage-panel"
        role="tabpanel"
        aria-labelledby={`stage-tab-${index}`}
        className="glass mt-12 rounded-2xl border border-gold/20 p-6 md:p-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage.number}
            initial={reduce ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: -12 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-10 lg:grid-cols-[1.2fr_1fr_1fr]"
          >
            <div>
              <p className="kicker">
                Stage {stage.number} of {String(stages.length).padStart(2, "0")}
              </p>
              <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ivory md:text-5xl">
                {stage.title}
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-silver">{stage.summary}</p>
            </div>
            <div className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <h3 className="kicker mb-4">Focus</h3>
              <ul className="space-y-2.5">
                {stage.focus.map((f) => (
                  <li key={f} className="flex gap-3 text-sm leading-relaxed text-silver">
                    <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <h3 className="kicker mb-4">Outputs</h3>
              <ul className="space-y-2.5">
                {stage.outputs.map((o) => (
                  <li key={o} className="flex gap-3 text-sm leading-relaxed text-silver">
                    <Icon name="check" size={16} className="mt-0.5 shrink-0 text-gold" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-silver transition-colors hover:text-gold disabled:opacity-30"
          >
            <Icon name="arrow-left" size={16} /> Previous
          </button>
          <span className="font-mono text-[11px] tracking-[0.2em] text-muted">
            {stage.number} / {String(stages.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === stages.length - 1}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-silver transition-colors hover:text-gold disabled:opacity-30"
          >
            Next <Icon name="arrow-right" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
