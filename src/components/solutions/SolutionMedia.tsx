import Image from "next/image";
import { domainById } from "@/content/domains";
import type { Solution } from "@/content/types";
import { SolutionVisual } from "./SolutionVisual";

type MediaSolution = Pick<Solution, "slug" | "number" | "name" | "domain" | "visual">;

/** Licensed photograph when configured, otherwise the vector plate. */
export function SolutionMedia({
  solution,
  idPrefix,
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
}: {
  solution: MediaSolution;
  idPrefix: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (solution.visual.image) {
    return (
      <Image
        src={solution.visual.image}
        alt={solution.visual.imageAlt ?? ""}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
    );
  }
  return (
    <SolutionVisual
      motif={solution.visual.motif}
      accent={domainById(solution.domain).accent}
      seed={solution.number}
      idPrefix={`${idPrefix}-${solution.slug}`}
      label={`Abstract visual for ${solution.name}`}
    />
  );
}
