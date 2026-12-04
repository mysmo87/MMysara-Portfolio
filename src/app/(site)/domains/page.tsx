import type { Metadata } from "next";
import Link from "next/link";
import { DomainMedia } from "@/components/domains/DomainMedia";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { Icon } from "@/components/ui/Icon";
import { PageIntro } from "@/components/ui/PageIntro";
import { Reveal } from "@/components/ui/Reveal";
import { domainExperiences } from "@/content/domain-experience";
import { domainById } from "@/content/domains";
import { solutionsByDomain } from "@/content/solutions";

export const metadata: Metadata = {
  title: "Operational Domains",
  description: "Six operational domains: mission challenges, solutions, interactive architectures, global practice and outlook.",
};

export default function DomainsPage() {
  const credited = domainExperiences.filter((d) => d.photo);
  return (
    <>
      <PageIntro
        kicker="Operational Domains"
        title={
          <>
            Six domains,
            <br />
            <span className="text-gold-gradient">one intelligence approach.</span>
          </>
        }
        intro={
          <p>
            Explore each domain&apos;s mission challenges, the solutions proposed for it, an interactive architecture, published global
            practice and an outlook over three horizons.
          </p>
        }
      />
      <section className="mx-auto w-full max-w-[1600px] px-6 pb-28 md:px-12 xl:px-20" aria-label="Domains">
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {domainExperiences.map((exp, i) => {
            const domain = domainById(exp.id);
            const count = solutionsByDomain(exp.id).length;
            return (
              <li key={exp.id}>
                <Reveal delay={Math.min(i * 0.06, 0.3)}>
                  <Link
                    href={`/domains/${exp.id}`}
                    className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-navy/25 transition-colors duration-500 hover:border-gold/50 hover:bg-navy/40"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 z-10 h-px origin-left scale-x-0 bg-gradient-to-r from-gold via-gold/60 to-transparent transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                    />
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <div className="absolute inset-0 transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]">
                        <DomainMedia experience={exp} idPrefix="hub" />
                      </div>
                      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-abyss/80 via-abyss/10 to-transparent" />
                      <span className="absolute left-4 top-4 rounded-full bg-abyss/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-gold">
                        DOMAIN {domain.number}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h2 className="font-display text-[1.45rem] font-semibold leading-[1.18] tracking-[-0.015em] text-ivory">{domain.name}</h2>
                      <p className="mt-3 text-sm leading-relaxed text-silver">{exp.headline}</p>
                      <span className="mt-auto flex items-center justify-between gap-3 pt-6">
                        <span className="meta">
                          {count} solution{count === 1 ? "" : "s"}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                          Explore Domain
                          <Icon name="arrow-right" size={16} className="transition-transform duration-500 group-hover:translate-x-1.5" />
                        </span>
                      </span>
                    </div>
                  </Link>
                </Reveal>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <DraftBadge status={domainExperiences.some((d) => d.status === "draft") ? "draft" : "approved"} />
          {credited.length > 0 && (
            <div className="min-w-0 basis-full">
              <p className="meta mb-2">Photography</p>
              <ul className="space-y-1 text-xs leading-relaxed text-muted">
                {credited.map((d) => (
                  <li key={d.id}>
                    {domainById(d.id).shortName}: {d.photo!.credit.author},{" "}
                    <a href={d.photo!.credit.licenseUrl} className="underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
                      {d.photo!.credit.license}
                    </a>
                    , via{" "}
                    <a href={d.photo!.credit.page} className="underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
                      Wikimedia Commons
                    </a>
                    {d.photo!.credit.changes ? `; ${d.photo!.credit.changes}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
