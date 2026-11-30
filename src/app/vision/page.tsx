import type { Metadata } from "next";
import Link from "next/link";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { Reveal } from "@/components/ui/Reveal";
import { vision } from "@/content/vision";

export const metadata: Metadata = { title: "My Vision" };

export default function VisionPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-6 pb-28 pt-10 md:px-12 xl:px-20 md:pt-14">
      <nav aria-label="Breadcrumb" className="meta mb-12 flex items-center gap-2">
        <Link href="/" className="hover:text-gold">Home</Link>
        <span aria-hidden="true" className="text-gold/50">/</span>
        <span className="text-silver">My Vision</span>
      </nav>

      <Reveal>
        <p className="kicker">My Vision</p>
        <blockquote className="mt-8 max-w-5xl">
          <p className="font-display text-[clamp(2.1rem,4.4vw,4.2rem)] font-normal leading-[1.12] tracking-[-0.03em] text-ivory">
            <span aria-hidden="true" className="text-gold-gradient">&ldquo;</span>
            {vision.statement.split(". ").map((sentence, i, all) => (
              <span key={i} className={i === 0 ? "" : "text-silver"}>
                {sentence}
                {i < all.length - 1 ? ". " : ""}
              </span>
            ))}
            <span aria-hidden="true" className="text-gold-gradient">&rdquo;</span>
          </p>
        </blockquote>
        <DraftBadge status={vision.status} className="mt-8" />
      </Reveal>

      <div className="mt-20 grid border-t border-line md:grid-cols-2 lg:grid-cols-3">
        {vision.principles.map((p, i) => (
          <Reveal key={p.title} delay={0.1 + i * 0.06} className="border-b border-line py-8 md:pr-10 lg:[&:nth-child(3n+2)]:px-10 lg:[&:nth-child(3n)]:pl-10">
            <span className="font-mono text-xs tracking-[0.2em] text-gold/80">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h2 className="mt-4 font-display text-3xl font-medium leading-tight text-ivory">{p.title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-silver">{p.text}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
