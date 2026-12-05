"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** Smooth, restrained transition between destinations. */
export default function Template({ children }: { children: ReactNode }) {
  // Same element on server and client; reduced motion only makes it instant.
  // See src/lib/reduced-motion.ts.
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={reduce ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
