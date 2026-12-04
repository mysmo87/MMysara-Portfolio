"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  ADVISOR_OPEN_EVENT,
  ADVISOR_PAGE_EVENT,
  lastAdvisorPage,
  type AdvisorContext,
  type AdvisorOpenDetail,
  type AdvisorPage,
} from "@/lib/advisor-types";
import { Icon } from "@/components/ui/Icon";
import { AdvisorChat } from "./AdvisorChat";

/** Opens the advisor drawer from anywhere, optionally with solution context. */
export function openAdvisor(context?: AdvisorContext) {
  window.dispatchEvent(
    new CustomEvent<AdvisorOpenDetail>(ADVISOR_OPEN_EVENT, { detail: { context } }),
  );
}

/** Discreet, persistent AI Advisor launcher with a slide-in conversation panel. */
export function AdvisorLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<AdvisorContext | undefined>();
  const reduce = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Domain pages report which tab is open, so answers fit what the visitor is reading.
  const [pageDetail, setPageDetail] = useState<AdvisorPage | undefined>();
  useEffect(() => {
    queueMicrotask(() => setPageDetail((current) => current ?? lastAdvisorPage()));
    const onPage = (e: Event) => setPageDetail((e as CustomEvent<AdvisorPage>).detail);
    window.addEventListener(ADVISOR_PAGE_EVENT, onPage);
    return () => window.removeEventListener(ADVISOR_PAGE_EVENT, onPage);
  }, []);
  const domainInPath = /^\/domains\/([a-z]+)\/?$/.exec(pathname)?.[1];
  const page: AdvisorPage | undefined = domainInPath
    ? { domain: domainInPath, tab: pageDetail?.domain === domainInPath ? pageDetail.tab : undefined }
    : undefined;

  useEffect(() => {
    const onOpen = (e: Event) => {
      setContext((e as CustomEvent<AdvisorOpenDetail>).detail?.context);
      setOpen(true);
    };
    window.addEventListener(ADVISOR_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ADVISOR_OPEN_EVENT, onOpen);
  }, []);

  // Close the panel when the visitor navigates.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const trigger = triggerRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [open]);

  if (pathname === "/advisor") return null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setContext(undefined);
          setOpen(true);
        }}
        aria-expanded={open}
        aria-controls="advisor-panel"
        aria-label="Ask My AI Advisor"
        className="glass group fixed bottom-5 right-5 z-40 flex h-12 items-center rounded-full border border-gold/40 px-[14px] text-ivory shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] transition-colors hover:border-gold/70 md:bottom-8 md:right-8"
      >
        <Icon name="advisor" size={18} className="shrink-0 text-gold" />
        <span
          aria-hidden="true"
          className={`overflow-hidden whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.18em] transition-[max-width,margin,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            pathname === "/"
              ? "ml-0 max-w-0 opacity-0 md:ml-3 md:max-w-[220px] md:opacity-100"
              : "ml-0 max-w-0 opacity-0 group-hover:ml-3 group-hover:max-w-[220px] group-hover:opacity-100 group-focus-visible:ml-3 group-focus-visible:max-w-[220px] group-focus-visible:opacity-100"
          }`}
        >
          Ask My AI Advisor
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-abyss/60 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              ref={panelRef}
              id="advisor-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Ask My AI Advisor"
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col border-l border-gold/20 bg-midnight/95 backdrop-blur-xl"
              initial={reduce ? { opacity: 0 } : { x: "100%" }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between px-5 py-4">
                <div>
                  <p className="kicker">AI Advisor</p>
                  <p className="mt-1 font-display text-2xl font-medium">Ask My AI Advisor</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-2 text-silver transition-colors hover:text-gold"
                  aria-label="Close the advisor"
                >
                  <Icon name="close" size={22} />
                </button>
              </div>
              <AdvisorChat variant="drawer" context={context} page={page} autoFocus />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
