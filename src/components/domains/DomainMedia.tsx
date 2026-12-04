import Image from "next/image";
import type { DomainExperience } from "@/content/domain-experience";
import { domainById } from "@/content/domains";
import { solutionsByDomain } from "@/content/solutions";
import { SolutionVisual } from "@/components/solutions/SolutionVisual";
import { assetPath } from "@/lib/deployment";

/** Licensed, credited photograph when one is approved; otherwise the domain's art-directed visual. */
export function DomainMedia({
  experience,
  idPrefix,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
}: {
  experience: DomainExperience;
  idPrefix: string;
  sizes?: string;
  priority?: boolean;
}) {
  const domain = domainById(experience.id);
  if (experience.photo) {
    return (
      <>
        <Image src={assetPath(experience.photo.src)} alt={experience.photo.alt} fill sizes={sizes} priority={priority} className="object-cover" />
        {/* A light tint keeps bright photographs in step with the site's night palette. */}
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-midnight/25 via-midnight/10 to-midnight/45" />
      </>
    );
  }
  const lead = solutionsByDomain(experience.id)[0];
  return (
    <SolutionVisual
      motif={lead.visual.motif}
      accent={domain.accent}
      seed={Number(domain.number) * 7}
      idPrefix={`${idPrefix}-${domain.id}`}
      label={`Abstract visual for ${domain.name}`}
    />
  );
}
