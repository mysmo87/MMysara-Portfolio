import type { Metadata } from "next";
import { StrategyBuilder } from "@/components/strategy/StrategyBuilder";
import { PageIntro } from "@/components/ui/PageIntro";
import { strategySteps } from "@/content/strategy-builder";

export const metadata: Metadata = { title: "Build Your AI Strategy" };

export default function BuildYourStrategyPage() {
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
