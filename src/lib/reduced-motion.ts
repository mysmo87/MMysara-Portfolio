"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Reduced motion without hydration mismatches.
 *
 * The server cannot know a visitor's motion setting, so the HTML it sends is
 * always the animated version. During hydration, everything React renders
 * (element types, classes, text, inline styles from `initial`) must match that
 * HTML. If it does not, React rebuilds the page on the client, which has
 * crashed the page for visitors who reduce motion. So:
 *
 * - `transition` may use motion's `useReducedMotion()` directly. It is never
 *   written into the HTML, and it makes entrance animations instant from the
 *   first frame.
 * - Anything that is rendered uses `useReducedMotionAfterHydration()`, which
 *   reads false until hydration has finished and the visitor's setting after.
 *
 * Children of `<AnimatePresence initial={false}>` may still use
 * `initial={reduce ? false : ...}`: their `initial` is ignored on first render.
 */
export function useReducedMotionAfterHydration(): boolean {
  const reduce = useReducedMotion();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return hydrated && reduce === true;
}
