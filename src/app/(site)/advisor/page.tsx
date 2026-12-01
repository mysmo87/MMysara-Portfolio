import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdvisorChat } from "@/components/advisor/AdvisorChat";
import { AdvisorFullScreen } from "@/components/advisor/AdvisorFullScreen";
import { solutions } from "@/content/solutions";

export const metadata: Metadata = { title: "Ask My AI Advisor" };

const solutionNames = Object.fromEntries(solutions.map((s) => [s.slug, s.name]));

export default function AdvisorPage() {
  return (
    <section className="mx-auto flex h-[calc(100dvh-var(--chrome-h))] w-full max-w-[1600px] flex-col px-4 pb-6 pt-6 md:px-12 xl:px-20">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="meta mb-4 flex items-center gap-2">
            <Link href="/" className="hover:text-gold">Home</Link>
            <span aria-hidden="true" className="text-gold/50">/</span>
            <span className="text-silver">Ask My AI Advisor</span>
          </nav>
          <h1 className="font-display text-4xl font-medium md:text-5xl">
            Ask My <span className="text-gold-gradient">AI Advisor</span>
          </h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-silver">
          A grounded conversation about the portfolio, technologies, methodology and vision. It uses
          approved information only.
        </p>
      </div>
      <div className="glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gold/20">
        <Suspense fallback={<AdvisorChat variant="full" />}>
          <AdvisorFullScreen solutionNames={solutionNames} />
        </Suspense>
      </div>
    </section>
  );
}
