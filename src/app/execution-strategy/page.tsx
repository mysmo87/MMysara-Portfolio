import type { Metadata } from "next";
import { ExecutionJourney } from "@/components/strategy/ExecutionJourney";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { PageIntro } from "@/components/ui/PageIntro";
import { methodology, methodologyStatus } from "@/content/methodology";

export const metadata: Metadata = { title: "Execution Strategy" };

export default function ExecutionStrategyPage() {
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
