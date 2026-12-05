"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import type { StrategyStep } from "@/content/strategy-builder";
import { Icon } from "@/components/ui/Icon";

type Answers = Record<string, string[]>;

/**
 * Version 1: visual structure and navigation only. Selections stay in the
 * browser tab and are not sent anywhere. No roadmap, recommendation, budget
 * or commitment is generated.
 */
export function StrategyBuilder({ steps }: { steps: StrategyStep[] }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const reduce = useReducedMotion();
  const total = steps.length + 1; // final summary step
  const isSummary = index === steps.length;
  const step = steps[index];
  const cardRef = useRef<HTMLDivElement>(null);

  // Changing step only swaps the card's content. On phones the visitor is often
  // scrolled down to Continue, so the next question would start above the
  // screen (or, from the step list, below it): bring the card's top back into
  // view, just under the sticky header (its scroll margin).
  const go = (next: number) => {
    setIndex(next);
    const card = cardRef.current;
    if (!card) return;
    const top = card.getBoundingClientRect().top;
    const margin = parseFloat(getComputedStyle(card).scrollMarginTop) || 0;
    if (top < margin || top > window.innerHeight * 0.75) {
      card.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  };

  const toggle = (s: StrategyStep, value: string) => {
    setAnswers((prev) => {
      const current = prev[s.id] ?? [];
      if (s.mode === "single") return { ...prev, [s.id]: [value] };
      if (current.includes(value)) return { ...prev, [s.id]: current.filter((v) => v !== value) };
      if (s.maxSelections && current.length >= s.maxSelections) return prev;
      return { ...prev, [s.id]: [...current, value] };
    });
  };

  const labelFor = (s: StrategyStep, v: string) => s.options.find((o) => o.value === v)?.label ?? v;

  return (
    <div className="grid gap-10 lg:grid-cols-[280px_1fr] lg:gap-14">
      {/* Step navigation */}
      <nav aria-label="Strategy steps">
        <ol className="space-y-1">
          {[...steps.map((s) => ({ id: s.id, number: s.number, title: s.title })), { id: "summary", number: "08", title: "Your starting point" }].map(
            (s, i) => {
              const active = i === index;
              const answered = i < steps.length && (answers[s.id]?.length ?? 0) > 0;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={active ? "step" : undefined}
                    className={`flex w-full items-center gap-4 border-l px-4 py-2.5 text-left text-sm transition-colors ${
                      active ? "border-gold text-ivory" : "border-line text-muted hover:text-silver"
                    }`}
                  >
                    <span className={`font-mono text-[10px] tracking-[0.2em] ${active ? "text-gold" : "text-muted"}`}>
                      {s.number}
                    </span>
                    <span className="flex-1">{s.title}</span>
                    {answered && <Icon name="check" size={14} className="text-gold" />}
                  </button>
                </li>
              );
            },
          )}
        </ol>
        <div className="mt-6 h-px bg-line">
          <div className="h-px bg-gold transition-[width] duration-700" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </nav>

      {/* Step content */}
      <div ref={cardRef} className="glass min-h-[460px] scroll-mt-[calc(var(--chrome-h)+16px)] rounded-2xl border border-gold/20 p-6 md:p-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={isSummary ? "summary" : step.id}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {!isSummary ? (
              <fieldset>
                <legend className="w-full">
                  <span className="kicker">
                    Step {step.number} · {step.title}
                  </span>
                  <span className="mt-4 block font-display text-4xl font-medium leading-tight text-ivory">
                    {step.prompt}
                  </span>
                  <span className="mt-3 block text-sm text-muted">
                    {step.mode === "single"
                      ? "Choose one."
                      : step.maxSelections
                        ? `Choose up to ${step.maxSelections}.`
                        : "Choose all that apply."}
                  </span>
                </legend>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {step.options.map((o) => {
                    const checked = answers[step.id]?.includes(o.value) ?? false;
                    return (
                      <label
                        key={o.value}
                        className={`flex cursor-pointer items-start gap-4 rounded-xl border p-4 transition-colors ${
                          checked ? "border-gold/70 bg-gold/[0.07]" : "border-line hover:border-gold/40"
                        }`}
                      >
                        <input
                          type={step.mode === "single" ? "radio" : "checkbox"}
                          name={step.id}
                          value={o.value}
                          checked={checked}
                          onChange={() => toggle(step, o.value)}
                          className="mt-1 accent-[#DFC18A]"
                        />
                        <span>
                          <span className="block text-[15px] text-ivory">{o.label}</span>
                          {o.hint && <span className="mt-1 block text-xs text-muted">{o.hint}</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ) : (
              <div>
                <p className="kicker">Step 08 · Your starting point</p>
                <h2 className="mt-4 font-display text-4xl font-medium leading-tight text-ivory">
                  Your context, <span className="text-gold-gradient">in one view.</span>
                </h2>
                <dl className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
                  {steps.map((s) => (
                    <div key={s.id} className="border-t border-line pt-3">
                      <dt className="meta">{s.title}</dt>
                      <dd className="mt-2 text-sm text-silver">
                        {answers[s.id]?.length ? answers[s.id].map((v) => labelFor(s, v)).join(", ") : <span className="text-muted">Not specified</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-10 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
                  <p className="kicker mb-2">Prototype</p>
                  <p className="text-sm leading-relaxed text-silver">
                    In a future version, this experience will generate a preliminary capability roadmap
                    and point to relevant solutions from the portfolio. That workflow is being defined
                    separately, so no recommendations are produced here. Your selections stay in this
                    browser tab and are not sent anywhere.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/contact" className="flex items-center gap-2 rounded-full border border-gold/60 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-gold transition-colors hover:bg-gold/10">
                    Discuss your context <Icon name="arrow-right" size={15} />
                  </Link>
                  <Link href="/solutions" className="flex items-center gap-2 rounded-full border border-line px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-silver transition-colors hover:border-gold/40 hover:text-ivory">
                    Explore the portfolio
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
          <button
            type="button"
            onClick={() => go(Math.max(0, index - 1))}
            disabled={index === 0}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-silver transition-colors hover:text-gold disabled:opacity-30"
          >
            <Icon name="arrow-left" size={16} /> Back
          </button>
          <span className="font-mono text-[11px] tracking-[0.2em] text-muted">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => go(Math.min(total - 1, index + 1))}
            disabled={isSummary}
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-silver transition-colors hover:text-gold disabled:opacity-30"
          >
            {index === total - 2 ? "Review" : "Continue"} <Icon name="arrow-right" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
