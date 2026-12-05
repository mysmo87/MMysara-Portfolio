"use client";

import { motion, useReducedMotion } from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

export function HeroHeadline({ lead, accent, tagline }: { lead: string; accent: string; tagline: string }) {
  // Server and client render the same start state; reduced motion only makes
  // the entrance instant. See src/lib/reduced-motion.ts.
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 24, filter: "blur(6px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: reduce ? { duration: 0 } : { duration: 1.1, delay, ease },
  });

  return (
    <div>
      <h1 className="font-display text-[clamp(3rem,6.4vw,6.6rem)] font-medium leading-[1.02] tracking-[-0.035em]">
        <motion.span {...rise(0.1)} className="inline-block text-ivory">
          {lead}
        </motion.span>{" "}
        <motion.span {...rise(0.3)} className="text-gold-gradient inline-block">
          {accent}
        </motion.span>
      </h1>
      <motion.div
        aria-hidden="true"
        className="gold-rule mt-5 w-[min(540px,72%)] origin-left md:mt-6"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={reduce ? { duration: 0 } : { duration: 1.4, delay: 0.55, ease }}
      />
      <motion.p
        {...rise(0.7)}
        className="mt-6 text-[clamp(1.2rem,2.1vw,2.2rem)] font-normal tracking-[-0.01em] text-ivory/85 md:mt-7"
      >
        {tagline}
      </motion.p>
    </div>
  );
}
