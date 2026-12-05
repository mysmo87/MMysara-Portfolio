import type { ReactNode } from "react";
import type { ClassicStory, SolutionStory, StoryPoint } from "@/content/solution-stories";
import { Icon } from "@/components/ui/Icon";

/**
 * Layout pieces for solution pages that carry a first-person story
 * (src/content/solution-stories.ts). Pages without a story never render these.
 */

export function Block({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`border-t border-line pt-5 ${className}`}>
      <h3 className="kicker mb-4">{title}</h3>
      {children}
    </div>
  );
}

export function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-silver">
          <span aria-hidden="true" className="mt-[0.7em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export const pad = (i: number) => String(i + 1).padStart(2, "0");

/** Numbered steps joined by arrows: a row on wide screens, a column on phones. */
export function Flow({ steps, columns }: { steps: StoryPoint[]; columns: string }) {
  return (
    <ol className={`grid gap-3 ${columns}`}>
      {steps.map((step, i) => (
        <li key={step.title} className="relative flex flex-col">
          <div className="h-full rounded-xl border border-line bg-navy/30 p-5">
            <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
            <p className="mt-3 text-[15px] font-medium text-ivory">{step.title}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-silver">{step.text}</p>
          </div>
          {i < steps.length - 1 && (
            <span aria-hidden="true" className="flex justify-center py-1 text-gold/70 lg:absolute lg:-right-3 lg:top-1/2 lg:z-10 lg:-translate-y-1/2 lg:py-0">
              <Icon name="arrow-right" size={18} className="rotate-90 lg:rotate-0" />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** The challenge and the intended outcome, shown above the tabs. */
export function StoryCards({ story }: { story: SolutionStory }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6" data-story-cards>
      <section aria-labelledby="story-challenge" className="rounded-2xl border border-line bg-navy/25 p-6 md:p-8">
        <h2 id="story-challenge" className="kicker">The Challenge</h2>
        <p className="mt-4 text-lg leading-relaxed text-ivory/90 md:text-xl">{story.challenge}</p>
      </section>
      <section aria-labelledby="story-outcome" className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-6 md:p-8">
        <h2 id="story-outcome" className="kicker">Intended Outcome</h2>
        <p className="mt-4 text-lg leading-relaxed text-ivory/90 md:text-xl">{story.outcome}</p>
      </section>
    </div>
  );
}

/** Story-led content for the first three tabs. The advisor tab is unchanged. */
export function storyPanels(story: ClassicStory) {
  const { businessOverview: overview, underTheHood: hood, evidence } = story;
  return {
    "business-overview": (
      <div className="space-y-12">
        <p className="max-w-3xl font-display text-2xl font-medium leading-snug text-ivory md:text-[28px]">{overview.lead}</p>
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {overview.audiences.map((audience) => (
            <Block key={audience.title} title={audience.title}>
              <p className="font-display text-xl font-medium leading-snug text-ivory md:text-2xl">{audience.question}</p>
              {audience.intro && <p className="mt-3 text-[15px] leading-relaxed text-silver">{audience.intro}</p>}
              <ol className="mt-6 space-y-5">
                {audience.points.map((point, i) => (
                  <li key={point.title} className="flex gap-4">
                    <span className="mt-0.5 font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
                    <span>
                      <span className="block text-[15px] font-medium text-ivory">{point.title}</span>
                      <span className="mt-1 block text-[15px] leading-relaxed text-silver">{point.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Block>
          ))}
        </div>
      </div>
    ),
    "under-the-hood": (
      <div className="space-y-12">
        <Block title="Architecture flow">
          <Flow steps={hood.flow} columns="lg:grid-cols-4 lg:gap-6" />
        </Block>
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-3">
          <Block title="Data quality and enrichment">
            <List items={hood.enrichment} />
          </Block>
          <Block title="Two different questions" className="lg:col-span-2">
            <div className="grid gap-4 md:grid-cols-2">
              {hood.models.map((model) => (
                <div key={model.title} className="rounded-xl border border-line bg-navy/25 p-5">
                  <p className="text-[15px] font-medium text-ivory">{model.title}</p>
                  <p className="mt-3 text-[15px] leading-relaxed text-silver">{model.question}</p>
                  <p className="mt-4 border-t border-line pt-3 text-sm leading-relaxed text-silver">
                    <span className="meta mr-2">Output</span>
                    {model.output}
                  </p>
                </div>
              ))}
            </div>
          </Block>
        </div>
        <Block title="Action workflow">
          <Flow steps={hood.action.steps} columns="lg:grid-cols-3 lg:gap-6" />
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <p className="rounded-xl border border-line bg-navy/25 p-5 text-[15px] leading-relaxed text-silver">
              <span className="meta mb-2 block">Example</span>
              {hood.action.example}
            </p>
            <div className="flex gap-4 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
              <Icon name="shield" size={26} className="shrink-0 text-gold" />
              <p className="text-[15px] leading-relaxed text-ivory/90">{hood.action.guardrail}</p>
            </div>
          </div>
        </Block>
      </div>
    ),
    "implementation-blueprint": (
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[1fr_1.5fr]">
        <Block title="What I prototyped">
          <p className="text-[17px] leading-relaxed text-ivory/90">{evidence.prototype}</p>
          <div className="mt-6 flex gap-4 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
            <Icon name="shield" size={26} className="shrink-0 text-gold" />
            <p className="text-[15px] leading-relaxed text-ivory/90">{evidence.caveat}</p>
          </div>
        </Block>
        <Block title="Proposed pilot measures">
          <p className="mb-5 inline-flex rounded-full border border-line px-3 py-1 text-xs text-silver">{evidence.measuresNote}</p>
          <ol className="grid gap-4 md:grid-cols-2">
            {evidence.measures.map((measure, i) => (
              <li key={measure.title} className="rounded-xl border border-line bg-navy/25 p-5">
                <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
                <p className="mt-3 text-[15px] font-medium text-ivory">{measure.title}</p>
                <p className="mt-2 text-[15px] leading-relaxed text-silver">{measure.text}</p>
              </li>
            ))}
          </ol>
        </Block>
      </div>
    ),
  };
}

/** Closing call to action with a direct email link. */
export function StoryContact({ story }: { story: SolutionStory }) {
  const { heading, text, email } = story.contact;
  return (
    <section
      aria-labelledby="story-contact"
      className="glass gold-hairline grid gap-6 rounded-2xl p-6 md:grid-cols-[1.4fr_1fr] md:items-center md:p-10"
      data-story-contact
    >
      <div>
        <h2 id="story-contact" className="font-display text-3xl font-medium leading-tight text-ivory md:text-4xl">
          {heading}
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-silver">{text}</p>
      </div>
      <a
        href={`mailto:${email}`}
        className="group inline-flex items-center gap-3 justify-self-start rounded-full border border-gold/40 px-5 py-3 text-base text-ivory transition-colors hover:border-gold hover:text-gold md:justify-self-end md:text-lg"
      >
        <Icon name="mail" size={20} className="shrink-0 text-gold" />
        <span className="break-all">{email}</span>
      </a>
    </section>
  );
}
