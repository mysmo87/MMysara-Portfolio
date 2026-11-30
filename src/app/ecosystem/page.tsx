import type { Metadata } from "next";
import { EcosystemTabs } from "@/components/ecosystem/EcosystemTabs";
import { TechnologyLandscape } from "@/components/ecosystem/TechnologyLandscape";
import { PageIntro } from "@/components/ui/PageIntro";
import { solutions } from "@/content/solutions";
import { layers, technologies, technologyDisclaimer } from "@/content/technologies";

export const metadata: Metadata = { title: "Technology Ecosystem" };

const solutionNames = Object.fromEntries(solutions.map((s) => [s.slug, s.name]));

export default function EcosystemPage() {
  return (
    <>
      <PageIntro
        kicker="02 · Technology Ecosystem"
        title={
          <>
            Vendor-agnostic,
            <br />
            <span className="text-gold-gradient">architecture-led.</span>
          </>
        }
        intro={
          <p>
            A layered view of potential technology choices, from cloud infrastructure to AI and
            automation. Selection always follows the mission.
          </p>
        }
        aside={<EcosystemTabs />}
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20">
        <TechnologyLandscape
          layers={layers}
          technologies={technologies}
          solutionNames={solutionNames}
          disclaimer={technologyDisclaimer}
        />
      </section>
    </>
  );
}
