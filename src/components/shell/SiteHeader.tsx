"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { brand } from "@/content/brand";
import { Icon } from "@/components/ui/Icon";
import { LiveClock } from "./LiveClock";
import { MenuOverlay } from "./MenuOverlay";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`relative z-30 h-[var(--header-h)] border-b transition-colors duration-500 ${
          scrolled ? "border-silver/10 bg-midnight/85 backdrop-blur-xl" : "border-silver/10 bg-midnight/30 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-[1600px] items-center justify-between gap-6 px-5 md:px-12 xl:px-20">
          <Link href="/" aria-label={`${brand.name}, home`} className="group flex items-center gap-4 md:gap-6">
            <span className="text-gold-gradient text-[2.1rem] font-bold leading-none tracking-[-0.06em] transition-opacity group-hover:opacity-90 md:text-[3rem]">
              {brand.monogram}.
            </span>
            <span aria-hidden="true" className="h-9 w-px bg-silver/35 md:h-11" />
            <span className="flex flex-col">
              <span className="text-[16px] font-medium leading-tight text-ivory md:text-[21px]">{brand.name}</span>
              <span className="mt-0.5 hidden text-[13px] leading-tight text-silver sm:block md:text-[15px]">
                {brand.title}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-5 xl:gap-6">
            <div className="hidden md:block">
              <LiveClock />
            </div>
            <span aria-hidden="true" className="hidden h-8 w-px bg-silver/25 md:block" />
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center text-gold transition-colors hover:text-ivory"
            >
              <Icon name="hamburger" size={30} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>
      <MenuOverlay open={open} onClose={close} />
    </>
  );
}
