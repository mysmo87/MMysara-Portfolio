import type { Metadata } from "next";
import { Suspense } from "react";
import { SolutionGallery, SolutionGrid } from "@/components/solutions/SolutionGallery";
import type { SolutionSummary } from "@/components/solutions/SolutionCard";
import { PageIntro } from "@/components/ui/PageIntro";
import { domains } from "@/content/domains";
import { solutions } from "@/content/solutions";

export const metadata: Metadata = { title: "Solution Portfolio" };

const summaries: SolutionSummary[] = solutions.map(
  ({ slug, number, name, domain, valueStatement, visual, status, basis }) => ({
    slug, number, name, domain, valueStatement, visual, status, basis,
  }),
);

export default function SolutionsPage() {
  return (
    <>
      <PageIntro
        kicker="01 · Solution Portfolio"
        title={
          <>
            Practical intelligence,
            <br />
            <span className="text-gold-gradient">operational impact.</span>
          </>
        }
        intro={
          <p>
            {solutions.length} intelligence solutions across {domains.length} operational domains. Each
            describes a proposed advisory capability and a potential implementation approach.
          </p>
        }
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20">
        <Suspense fallback={<SolutionGrid items={summaries} />}>
          <SolutionGallery items={summaries} />
        </Suspense>
      </section>
    </>
  );
}
