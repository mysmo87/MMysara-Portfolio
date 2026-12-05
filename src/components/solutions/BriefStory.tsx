import { BRIEF_STATUS, type BriefStory } from "@/content/solution-stories-rollout";
import { Icon } from "@/components/ui/Icon";
import { Block, List, pad } from "./SolutionStory";

/**
 * Renders the content tabs of the rollout pages (kind: "brief" in
 * src/content/solution-stories-rollout.ts) with the pilots' building blocks and
 * styling. The pilot pages use their own renderers and are not affected.
 */

const STEP_COLUMNS: Record<number, string> = {
  1: "max-w-3xl",
  2: "lg:grid-cols-2 lg:gap-6",
  3: "lg:grid-cols-3 lg:gap-6",
  4: "lg:grid-cols-4 lg:gap-6",
};

/** Numbered cards joined by arrows: a row on wide screens, a column on phones. */
function Steps({ steps, titles = false }: { steps: string[]; titles?: boolean }) {
  return (
    <ol className={`grid gap-3 ${STEP_COLUMNS[steps.length] ?? STEP_COLUMNS[4]}`}>
      {steps.map((step, i) => (
        <li key={step} className="relative flex flex-col">
          <div className="h-full rounded-xl border border-line bg-navy/30 p-5">
            <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
            <p className={titles ? "mt-3 text-[15px] font-medium text-ivory" : "mt-3 text-[15px] leading-relaxed text-ivory/90"}>{step}</p>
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

function Callout({ text }: { text: string }) {
  return (
    <div className="flex gap-4 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
      <Icon name="shield" size={26} className="shrink-0 text-gold" />
      <p className="text-[15px] leading-relaxed text-ivory/90">{text}</p>
    </div>
  );
}

/** Points on the left, callouts on the right; a single column when only one is present. */
function PointsAndCallouts({ points, callouts }: { points?: string[]; callouts?: string[] }) {
  const hasPoints = !!points?.length;
  const hasCallouts = !!callouts?.length;
  if (!hasPoints && !hasCallouts) return null;
  return (
    <div className={`grid gap-x-10 gap-y-6 lg:items-start ${hasPoints && hasCallouts ? "lg:grid-cols-2" : "max-w-3xl"}`}>
      {hasPoints && <List items={points} />}
      {hasCallouts && (
        <div className="space-y-4">
          {callouts.map((text) => (
            <Callout key={text} text={text} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Panels for the three content tabs. The advisor tab is unchanged. */
export function briefPanels(story: BriefStory) {
  const { overview, hood, pilot } = story;
  return {
    "business-overview": (
      <div className="space-y-12">
        <Block title="Illustrative scenario">
          <Steps steps={overview.scenario} />
          {(overview.notes || overview.boundaries) && (
            <div className="mt-8">
              <PointsAndCallouts points={overview.notes} callouts={overview.boundaries} />
            </div>
          )}
        </Block>
      </div>
    ),
    "under-the-hood": (
      <div className="space-y-12">
        <Block title="Architecture flow">
          <Steps steps={hood.flow} titles />
        </Block>
        <Block title="Design principles">
          <PointsAndCallouts points={hood.principles} callouts={hood.boundary ? [hood.boundary] : undefined} />
        </Block>
      </div>
    ),
    "implementation-blueprint": (
      <div className="space-y-12">
        <div className="rounded-2xl border border-gold/30 bg-gold/[0.05] p-6 md:p-8" data-evidence-status>
          <span className="meta inline-flex rounded-full border border-line px-2 py-1 text-silver">Proposed capability</span>
          <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-ivory/90">{BRIEF_STATUS}</p>
        </div>
        <Block title="Proposed pilot">
          <ol className={`grid gap-4 ${pilot.length === 1 ? "max-w-3xl" : pilot.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {pilot.map((item, i) => (
              <li key={item} className="rounded-xl border border-line bg-navy/25 p-5">
                <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
                <p className="mt-3 text-[15px] leading-relaxed text-silver">{item}</p>
              </li>
            ))}
          </ol>
        </Block>
      </div>
    ),
  };
}
