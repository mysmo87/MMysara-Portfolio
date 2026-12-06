import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExecutionJourney } from "@/components/strategy/ExecutionJourney";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { PageIntro } from "@/components/ui/PageIntro";
import { features } from "@/content/features";
import { methodology, methodologyStatus } from "@/content/methodology";

// No title while hidden, so the "not found" response does not name the page.
export const metadata: Metadata = features.executionStrategy ? { title: "Execution Strategy" } : {};

export default function ExecutionStrategyPage() {
  // Hidden while its feature switch is off (features.ts); the page itself is kept.
  if (!features.executionStrategy) notFound();
  return (
    <>
      <PageIntro
        kicker="Execution Strategy"
        title={
          <>
            From mission
            <br />
            <span className="text-gold-gradient">to measurable impact.</span>
          </>
        }
        intro={
          <>
            <p>
              A seven-stage journey that connects strategic intent to operational capability. Select a
              stage, or use the arrow keys, to move through the journey.
            </p>
            <DraftBadge status={methodologyStatus} className="mt-5" />
          </>
        }
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20">
        <ExecutionJourney stages={methodology} />
      </section>
    </>
  );
}
