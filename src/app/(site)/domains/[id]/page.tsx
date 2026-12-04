import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DomainMedia } from "@/components/domains/DomainMedia";
import { DomainTabs } from "@/components/domains/DomainTabs";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import type { SolutionSummary } from "@/components/solutions/SolutionCard";
import { domainExperiences, experienceFor } from "@/content/domain-experience";
import { domainById, domains } from "@/content/domains";
import { solutionsByDomain } from "@/content/solutions";
import type { DomainId } from "@/content/types";

export function generateStaticParams() {
  return domainExperiences.map((d) => ({ id: d.id }));
}

const isDomainId = (id: string): id is DomainId => domains.some((d) => d.id === id);

export async function generateMetadata(props: PageProps<"/domains/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  if (!isDomainId(id)) return { title: "Domain not found" };
  const domain = domainById(id);
  const exp = experienceFor(id);
  return { title: domain.name, description: exp?.overview ?? domain.summary };
}

export default async function DomainPage(props: PageProps<"/domains/[id]">) {
  const { id } = await props.params;
  if (!isDomainId(id)) notFound();
  const exp = experienceFor(id);
  if (!exp) notFound();
  const domain = domainById(id);
  const solutions: SolutionSummary[] = solutionsByDomain(id).map(({ slug, number, name, domain: d, valueStatement, visual, status, basis }) => ({
    slug, number, name, domain: d, valueStatement, visual, status, basis,
  }));
  const index = domainExperiences.findIndex((d) => d.id === id);
  const prev = domainById(domainExperiences[(index - 1 + domainExperiences.length) % domainExperiences.length].id);
  const next = domainById(domainExperiences[(index + 1) % domainExperiences.length].id);

  return (
    <article className="pb-28">
      <header className="mx-auto grid w-full max-w-[1600px] gap-10 px-6 pt-10 md:px-12 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:items-end xl:px-20">
        <Reveal>
          <nav aria-label="Breadcrumb" className="meta mb-8 flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-gold">Home</Link>
            <span aria-hidden="true" className="text-gold/50">/</span>
            <Link href="/domains" className="hover:text-gold">Operational Domains</Link>
          </nav>
          <p className="kicker">
            Domain {domain.number} · {domain.name}
          </p>
          <h1 className="mt-5 font-display text-5xl font-medium leading-[1.02] tracking-[-0.025em] md:text-6xl">{exp.headline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-silver">{exp.overview}</p>
          <DraftBadge status={exp.status} className="mt-6" />
        </Reveal>
        <Reveal delay={0.15}>
          <figure>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-gold/25">
              <DomainMedia experience={exp} idPrefix="hero" priority sizes="(min-width: 1024px) 50vw, 100vw" />
            </div>
            {exp.photo && (
              <figcaption className="mt-2 text-[11px] text-muted">
                Photo: {exp.photo.credit.author},{" "}
                <a href={exp.photo.credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                  {exp.photo.credit.license}
                </a>
                , via{" "}
                <a href={exp.photo.credit.page} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                  Wikimedia Commons
                </a>
                {exp.photo.credit.changes ? `; ${exp.photo.credit.changes}` : ""}
              </figcaption>
            )}
          </figure>
        </Reveal>
      </header>

      {exp.figures.length > 0 && (
        <section aria-label="Context figures" className="mx-auto mt-14 w-full max-w-[1600px] px-6 md:px-12 xl:px-20">
          <div className="grid gap-4 md:grid-cols-3">
            {exp.figures.map((f) => (
              <div key={f.value + f.label} className="flex flex-col rounded-2xl border border-line bg-navy/25 p-6">
                <p className="font-display text-4xl font-medium tracking-[-0.02em] text-gold-gradient md:text-5xl">{f.value}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-silver">{f.label}</p>
                <a
                  href={f.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] text-muted underline-offset-4 hover:text-gold hover:underline"
                >
                  Source: {f.source.publisher}, {f.source.published}
                  <Icon name="arrow-up-right" size={12} />
                  <span className="sr-only">(opens the publisher&apos;s page in a new tab)</span>
                </a>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Third-party figures, shown as context with their sources. They do not describe the site owner&apos;s work.</p>
        </section>
      )}

      <section className="mx-auto mt-16 w-full max-w-[1600px] px-6 md:px-12 xl:px-20" aria-label="Domain details">
        <DomainTabs experience={exp} domainName={domain.name} solutions={solutions} />
        <p className="mt-12 max-w-3xl border-l border-gold/40 pl-4 text-xs leading-relaxed text-muted">
          This page describes proposed advisory capabilities, an illustrative architecture and an indicative outlook. External examples are
          published by the organizations named and do not describe engagements of the site owner. Content remains subject to approval.
        </p>
      </section>

      <nav aria-label="More domains" className="mx-auto mt-20 grid w-full max-w-[1600px] gap-4 px-6 md:grid-cols-2 md:px-12 xl:px-20">
        {[
          { d: prev, dir: "Previous domain", icon: "arrow-left" as const },
          { d: next, dir: "Next domain", icon: "arrow-right" as const },
        ].map(({ d, dir, icon }) => (
          <Link
            key={dir}
            href={`/domains/${d.id}`}
            className="group flex items-center justify-between gap-4 rounded-2xl border border-line bg-navy/25 p-6 transition-colors hover:border-gold/50"
          >
            <span>
              <span className="meta block">{dir}</span>
              <span className="mt-2 block font-display text-xl text-ivory">{d.name}</span>
            </span>
            <Icon name={icon} size={20} className="shrink-0 text-gold" />
          </Link>
        ))}
      </nav>
    </article>
  );
}
