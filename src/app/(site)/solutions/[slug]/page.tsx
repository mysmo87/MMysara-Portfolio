import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { briefPanels } from "@/components/solutions/BriefStory";
import { SolutionDetailTabs } from "@/components/solutions/SolutionDetailTabs";
import { SolutionMedia } from "@/components/solutions/SolutionMedia";
import { sectionPanels } from "@/components/solutions/SectionStory";
import { StoryCards, StoryContact, storyPanels } from "@/components/solutions/SolutionStory";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { domainById } from "@/content/domains";
import { storyFor } from "@/content/solution-stories";
import { solutionBySlug, solutionCode, solutions } from "@/content/solutions";
import { technologiesForSolution } from "@/content/technologies";

export function generateStaticParams() {
  return solutions.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const solution = solutionBySlug(slug);
  return solution
    ? { title: solution.name, description: solution.valueStatement }
    : { title: "Solution not found" };
}

export default async function SolutionPage(props: PageProps<"/solutions/[slug]">) {
  const { slug } = await props.params;
  const solution = solutionBySlug(slug);
  if (!solution) notFound();

  const domain = domainById(solution.domain);
  const index = solutions.findIndex((s) => s.slug === solution.slug);
  const prev = solutions[(index - 1 + solutions.length) % solutions.length];
  const next = solutions[(index + 1) % solutions.length];
  // Pilot: a first-person story replaces the default layout where one exists.
  const story = storyFor(solution.slug);
  const technologies = technologiesForSolution(solution.slug).map((t) => ({
    id: t.id,
    name: t.name,
    layer: t.layer,
  }));

  return (
    <article className="pb-28">
      <header className="mx-auto grid w-full max-w-[1600px] gap-10 px-6 pt-10 md:px-12 xl:px-20 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:items-end">
        <Reveal>
          <nav aria-label="Breadcrumb" className="meta mb-8 flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-gold">Home</Link>
            <span aria-hidden="true" className="text-gold/50">/</span>
            <Link href="/solutions" className="hover:text-gold">Solution Portfolio</Link>
            <span aria-hidden="true" className="text-gold/50">/</span>
            <Link href={`/domains/${domain.id}`} className="hover:text-gold">
              {domain.shortName}
            </Link>
          </nav>
          <p className="kicker">
            {solutionCode(solution)} · Domain {domain.number} · {domain.name}
          </p>
          <h1 className="mt-5 font-display text-5xl font-medium leading-[1.02] tracking-[-0.025em] md:text-7xl">
            {solution.name}
          </h1>
          {story?.subtitle && (
            <p className="mt-4 font-display text-2xl font-medium text-gold md:text-3xl">{story.subtitle}</p>
          )}
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-silver">{story?.introduction ?? solution.valueStatement}</p>
          <DraftBadge status={solution.status} basis={solution.basis} className="mt-6" />
        </Reveal>
        <Reveal delay={0.15}>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-gold/25">
            <SolutionMedia solution={solution} idPrefix="hero" priority sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
        </Reveal>
      </header>

      {story && (
        <section className="mx-auto mt-14 w-full max-w-[1600px] px-6 md:px-12 xl:px-20" aria-label="Challenge and intended outcome">
          <StoryCards story={story} />
        </section>
      )}

      <section className="mx-auto mt-16 w-full max-w-[1600px] px-6 md:px-12 xl:px-20" aria-label="Solution details">
        <SolutionDetailTabs
          solution={solution}
          technologies={technologies}
          labels={story?.tabLabels}
          panels={
            !story
              ? undefined
              : story.kind === "sections"
                ? sectionPanels(story)
                : story.kind === "brief"
                  ? briefPanels(story)
                  : storyPanels(story)
          }
        />
        <p className="mt-12 max-w-3xl border-l border-gold/40 pl-4 text-xs leading-relaxed text-muted">
          This page describes a proposed advisory capability and a potential implementation approach.
          It is not a product, does not describe a completed engagement, and remains subject to
          approval. Technical details are indicative and configurable.
        </p>
      </section>

      <nav
        aria-label="More solutions"
        className="mx-auto mt-20 grid w-full max-w-[1600px] gap-4 px-6 md:grid-cols-2 md:px-12 xl:px-20"
      >
        {[
          { s: prev, label: "Previous solution", icon: "arrow-left" as const },
          { s: next, label: "Next solution", icon: "arrow-right" as const },
        ].map(({ s, label, icon }) => (
          <Link
            key={label}
            href={`/solutions/${s.slug}`}
            className={`group flex items-center gap-5 rounded-2xl border border-line p-6 transition-colors hover:border-gold/50 ${
              icon === "arrow-right" ? "md:flex-row-reverse md:text-right" : ""
            }`}
          >
            <Icon name={icon} size={20} className="shrink-0 text-gold" />
            <span>
              <span className="meta block">{label}</span>
              <span className="mt-2 block font-display text-2xl font-medium text-ivory group-hover:text-gold">
                {s.name}
              </span>
            </span>
          </Link>
        ))}
      </nav>

      {story && (
        <div className="mx-auto mt-20 w-full max-w-[1600px] px-6 md:px-12 xl:px-20">
          <StoryContact story={story} />
        </div>
      )}
    </article>
  );
}
