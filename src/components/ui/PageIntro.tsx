import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface PageIntroProps {
  kicker: string;
  title: ReactNode;
  intro?: ReactNode;
  trail?: { label: string; href: string }[];
  aside?: ReactNode;
}

/** Shared opening block for inner pages, with a consistent route home. */
export function PageIntro({ kicker, title, intro, trail = [], aside }: PageIntroProps) {
  return (
    <header className="relative mx-auto w-full max-w-[1600px] px-6 pb-10 pt-10 md:px-12 md:pt-14 xl:px-20">
      <nav aria-label="Breadcrumb" className="meta mb-8 flex flex-wrap items-center gap-2">
        <Link href="/" className="transition-colors hover:text-gold">
          Home
        </Link>
        {trail.map((t) => (
          <span key={t.href} className="flex items-center gap-2">
            <span aria-hidden="true" className="text-gold/50">/</span>
            <Link href={t.href} className="transition-colors hover:text-gold">
              {t.label}
            </Link>
          </span>
        ))}
      </nav>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <Reveal className="max-w-3xl">
          <p className="kicker mb-5">{kicker}</p>
          <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-[-0.03em] text-ivory md:text-[4.2rem]">
            {title}
          </h1>
          {intro && (
            <div className="mt-6 max-w-2xl text-base leading-relaxed text-silver md:text-lg">
              {intro}
            </div>
          )}
        </Reveal>
        {aside && <Reveal delay={0.15}>{aside}</Reveal>}
      </div>
    </header>
  );
}
