import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StrategyBuilder } from "@/components/strategy/StrategyBuilder";
import { PageIntro } from "@/components/ui/PageIntro";
import { strategySteps } from "@/content/strategy-builder";
import { features } from "@/content/features";

// No title while hidden, so the "not found" response does not name the feature.
export const metadata: Metadata = features.strategyBuilder ? { title: "Build Your AI Strategy" } : {};

export default function BuildYourStrategyPage() {
  // Hidden while its feature switch is off (features.ts); the page itself is kept.
  if (!features.strategyBuilder) notFound();
  return (
    <>
      <PageIntro
        kicker="Build Your AI Strategy"
        title={
          <>
            Where does your
            <br />
            <span className="text-gold-gradient">journey begin?</span>
          </>
        }
        intro={
          <p>
            Describe your organization, priorities and current capabilities to frame a first
            conversation about intelligence and AI.
          </p>
        }
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20">
        <StrategyBuilder steps={strategySteps} />
      </section>
    </>
  );
}
