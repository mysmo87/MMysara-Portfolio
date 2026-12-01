import { HeroHeadline } from "@/components/shell/HeroHeadline";
import { EntryCard } from "@/components/ui/EntryCard";
import { Reveal } from "@/components/ui/Reveal";
import { brand, homeCards } from "@/content/brand";

export default function HomePage() {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-var(--chrome-h))] w-full max-w-[1600px] flex-col px-6 pb-28 pt-[clamp(2.5rem,9vh,6.5rem)] md:px-12 xl:px-20">
      <div className="lg:pl-14">
        <HeroHeadline lead={brand.headline.lead} accent={brand.headline.accent} tagline={brand.tagline} />
        <Reveal delay={0.9}>
          <nav aria-label="Explore" className="mt-[clamp(2.5rem,7vh,5.5rem)] grid max-w-[980px] gap-6 md:grid-cols-2 md:gap-9">
            {homeCards.map(({ title, description, href, icon }) => (
              <EntryCard key={href} title={title} description={description} href={href} icon={icon} />
            ))}
          </nav>
        </Reveal>
      </div>
    </section>
  );
}
