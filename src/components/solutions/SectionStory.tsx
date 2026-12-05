import type { ReactNode } from "react";
import type { SectionStory, StoryBlock, StoryContent, StorySection, StoryTone } from "@/content/solution-stories";
import { Icon } from "@/components/ui/Icon";
import { Block, Flow, List, pad } from "./SolutionStory";

/**
 * Renders the content tabs of a section-based solution story
 * (kind: "sections" in src/content/solution-stories.ts). Uses the same
 * building blocks and styling as the first pilot page.
 */

const FLOW_COLUMNS: Record<number, string> = {
  2: "lg:grid-cols-2 lg:gap-6",
  3: "lg:grid-cols-3 lg:gap-6",
  4: "lg:grid-cols-4 lg:gap-6",
};

const GRID_COLUMNS = (n: number) => (n === 3 ? "md:grid-cols-3" : n >= 2 ? "md:grid-cols-2" : "");

const ROW_LAYOUT: Record<"halves" | "thirds" | "narrow-wide", string> = {
  halves: "lg:grid-cols-2",
  thirds: "lg:grid-cols-3",
  "narrow-wide": "lg:grid-cols-[1fr_1.5fr]",
};

const TONE: Record<StoryTone, { card: string; dot: string }> = {
  ready: { card: "border-gold/35 bg-gold/[0.05]", dot: "bg-gold" },
  partial: { card: "border-line bg-navy/25", dot: "border border-gold/80 bg-transparent" },
  gap: { card: "border-signal-red/40 bg-signal-red/[0.06]", dot: "bg-signal-red" },
};

function Callout({ text }: { text: string }) {
  return (
    <div className="flex gap-4 rounded-xl border border-gold/30 bg-gold/[0.05] p-5">
      <Icon name="shield" size={26} className="shrink-0 text-gold" />
      <p className="text-[15px] leading-relaxed text-ivory/90">{text}</p>
    </div>
  );
}

function Content({ item }: { item: StoryContent }): ReactNode {
  switch (item.type) {
    case "text":
      return item.emphasis ? (
        <p className="max-w-3xl text-[17px] leading-relaxed text-ivory/90">{item.text}</p>
      ) : (
        <p className="max-w-3xl text-[15px] leading-relaxed text-silver">{item.text}</p>
      );
    case "list":
      return <List items={item.items} />;
    case "flow":
      return <Flow steps={item.steps} columns={FLOW_COLUMNS[item.steps.length] ?? FLOW_COLUMNS[4]} />;
    case "stages":
      return item.variant === "list" ? (
        <ol className="space-y-5">
          {item.items.map((stage, i) => (
            <li key={stage.title} className="flex gap-4">
              <span className="mt-0.5 font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
              <span>
                <span className="block text-[15px] font-medium text-ivory">{stage.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-silver">{stage.text}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <ol className={`grid gap-4 ${GRID_COLUMNS(item.items.length)}`}>
          {item.items.map((stage, i) => (
            <li key={stage.title} className="rounded-xl border border-line bg-navy/25 p-5">
              <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
              <p className="mt-3 text-[15px] font-medium text-ivory">{stage.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-silver">{stage.text}</p>
              {stage.points && (
                <div className="mt-4">
                  <List items={stage.points} />
                </div>
              )}
            </li>
          ))}
        </ol>
      );
    case "compare":
      return (
        <div className={`grid gap-4 ${GRID_COLUMNS(item.items.length)}`}>
          {item.items.map((card) => (
            <div key={card.title} className="flex flex-col rounded-xl border border-line bg-navy/25 p-5">
              {card.label && <span className="meta mb-2 block">{card.label}</span>}
              <p className="text-[15px] font-medium text-ivory">{card.title}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-silver">{card.text}</p>
              {card.points && (
                <div className="mt-4">
                  <List items={card.points} />
                </div>
              )}
              {card.footer && (
                <div className="mt-auto pt-4">
                  <p className="border-t border-line pt-3 text-sm leading-relaxed text-silver">
                    <span className="meta mr-2">{card.footer.title}</span>
                    {card.footer.text}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      );
    case "states":
      return (
        <ul className={`grid gap-3 ${item.items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {item.items.map((state) => (
            <li key={state.label} className={`rounded-xl border p-4 ${TONE[state.tone].card}`}>
              <span className="flex items-center gap-2.5 text-[15px] font-medium text-ivory">
                <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${TONE[state.tone].dot}`} />
                {state.label}
              </span>
              <span className="mt-2 block text-sm leading-relaxed text-silver">{state.text}</span>
            </li>
          ))}
        </ul>
      );
    case "callout":
      return <Callout text={item.text} />;
    case "example":
      return (
        <p className="rounded-xl border border-line bg-navy/25 p-5 text-[15px] leading-relaxed text-silver">
          <span className="meta mb-2 block">{item.label}</span>
          {item.text}
        </p>
      );
    case "note":
      return <p className="inline-flex rounded-full border border-line px-3 py-1 text-xs text-silver">{item.text}</p>;
    case "measures":
      return (
        <ol className={`grid gap-4 ${GRID_COLUMNS(item.items.length)}`}>
          {item.items.map((measure, i) => (
            <li key={measure.title} className="rounded-xl border border-line bg-navy/25 p-5">
              <span className="font-mono text-[11px] tracking-[0.2em] text-gold">{pad(i)}</span>
              <p className="mt-3 text-[15px] font-medium text-ivory">{measure.title}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-silver">{measure.text}</p>
            </li>
          ))}
        </ol>
      );
    case "pair":
      return (
        <div className="grid gap-4 lg:grid-cols-2">
          {item.items.map((inner, i) => (
            <Content key={i} item={inner} />
          ))}
        </div>
      );
  }
}

function BlockView({ block }: { block: StoryBlock }) {
  return (
    <Block title={block.title} className={block.span === 2 ? "lg:col-span-2" : ""}>
      <div className="space-y-6">
        {block.content.map((item, i) => (
          <Content key={i} item={item} />
        ))}
      </div>
    </Block>
  );
}

function Section({ section }: { section: StorySection }) {
  if (section.type === "lead") {
    return <p className="max-w-3xl font-display text-2xl font-medium leading-snug text-ivory md:text-[28px]">{section.text}</p>;
  }
  if (section.type === "row") {
    return (
      <div className={`grid gap-x-10 gap-y-12 ${ROW_LAYOUT[section.layout]}`}>
        {section.blocks.map((block) => (
          <BlockView key={block.title} block={block} />
        ))}
      </div>
    );
  }
  return <BlockView block={section} />;
}

/** Panels for the three content tabs. The advisor tab is unchanged. */
export function sectionPanels(story: SectionStory) {
  const panel = (sections: StorySection[]) => (
    <div className="space-y-12">
      {sections.map((section, i) => (
        <Section key={i} section={section} />
      ))}
    </div>
  );
  return {
    "business-overview": panel(story.tabs["business-overview"]),
    "under-the-hood": panel(story.tabs["under-the-hood"]),
    "implementation-blueprint": panel(story.tabs["implementation-blueprint"]),
  };
}
