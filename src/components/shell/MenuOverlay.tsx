"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { brand } from "@/content/brand";
import { visibleNavigation } from "@/content/navigation";
import { Icon } from "@/components/ui/Icon";
import { LiveClock } from "./LiveClock";

const subscribe = () => () => {};

interface MenuOverlayProps {
  open: boolean;
  onClose: () => void;
}

/** Menu entries visitors can reach (switched-off features are left out). */
const navigation = visibleNavigation();

export function MenuOverlay({ open, onClose }: MenuOverlayProps) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  // Close when the route changes.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  // Lock scroll, trap focus and support Escape while open.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [],
      );
    // Focus the dialog itself, not its first link: on phones a focused link
    // shows a focus outline the visitor never asked for. Tab still moves into
    // the menu, and screen readers announce the dialog.
    requestAnimationFrame(() => panelRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (document.activeElement === panelRef.current) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="site-menu"
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          aria-label="Site navigation"
          className="fixed inset-0 z-[60] overflow-y-auto bg-abyss/92 outline-none backdrop-blur-xl"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mx-auto flex min-h-full w-full max-w-[1600px] flex-col px-6 pb-12 pt-6 md:px-12 xl:px-20">
            <div className="flex items-center justify-between">
              <span className="kicker">Navigation</span>
              <button
                type="button"
                onClick={onClose}
                className="group flex items-center gap-3 py-2 text-silver transition-colors hover:text-gold"
              >
                <span className="meta text-current">Close</span>
                <Icon name="close" size={22} />
              </button>
            </div>

            <div className="mt-6 grid flex-1 gap-12 md:mt-10 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
              <nav aria-label="Primary">
                <ol className="border-t border-line">
                  {navigation.map((item, i) => {
                    const active =
                      item.href === "/" ? pathname === "/" : pathname === item.href;
                    return (
                      <motion.li
                        key={item.href}
                        className="border-b border-line"
                        initial={reduce ? false : { opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 + i * 0.035, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className="group flex items-baseline gap-6 py-3 md:py-5"
                        >
                          <span className="font-mono text-xs tracking-[0.2em] text-gold/70">
                            {item.number}
                          </span>
                          <span
                            className={`font-display text-xl font-medium tracking-[-0.02em] transition-colors md:text-[2.1rem] ${
                              active ? "text-gold" : "text-ivory group-hover:text-gold"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="ml-auto hidden text-sm text-muted transition-colors group-hover:text-silver md:inline">
                            {item.description}
                          </span>
                        </Link>
                      </motion.li>
                    );
                  })}
                </ol>
              </nav>

              <aside className="flex flex-col justify-end gap-6 border-line lg:border-l lg:pl-12">
                <div className="md:hidden">
                  <LiveClock compact />
                </div>
                <p className="font-display text-4xl font-medium leading-tight tracking-[-0.03em]">
                  {brand.headline.lead}{" "}
                  <span className="text-gold-gradient">{brand.headline.accent}</span>
                </p>
                <p className="max-w-sm text-sm leading-relaxed text-silver">{brand.tagline}</p>
                <div className="h-px w-16 bg-gold/50" />
                <div>
                  <p className="text-sm text-ivory">{brand.name}</p>
                  <p className="meta mt-1">{brand.positioning}</p>
                </div>
              </aside>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
