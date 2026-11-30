import Link from "next/link";
import { domainById } from "@/content/domains";
import { solutionCode } from "@/content/solutions";
import type { Solution } from "@/content/types";
import { Icon } from "@/components/ui/Icon";
import { SolutionMedia } from "./SolutionMedia";

export type SolutionSummary = Pick<
  Solution,
  "slug" | "number" | "name" | "domain" | "valueStatement" | "visual" | "status" | "basis"
>;

export function SolutionCard({ solution }: { solution: SolutionSummary }) {
  const domain = domainById(solution.domain);
  return (
    <Link
      href={`/solutions/${solution.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-navy/25 transition-colors duration-500 hover:border-gold/50 hover:bg-navy/40"
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-10 h-px origin-left scale-x-0 bg-gradient-to-r from-gold via-gold/60 to-transparent transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
      />
      <div className="relative aspect-[16/10] overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]">
          <SolutionMedia solution={solution} idPrefix="card" />
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-abyss/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-gold">
          {solutionCode(solution)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="meta">
          Domain {domain.number} · {domain.shortName}
        </p>
        <h3 className="mt-3 font-display text-[1.45rem] font-semibold leading-[1.18] tracking-[-0.015em] text-ivory">
          {solution.name}
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-silver">{solution.valueStatement}</p>
        <span className="mt-auto flex items-center gap-2 pt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
          Explore Solution
          <Icon
            name="arrow-right"
            size={16}
            className="transition-transform duration-500 group-hover:translate-x-1.5"
          />
        </span>
      </div>
    </Link>
  );
}
