import type { Metadata } from "next";
import Link from "next/link";
import { DraftBadge } from "@/components/ui/DraftBadge";
import { Icon } from "@/components/ui/Icon";
import { PageIntro } from "@/components/ui/PageIntro";
import { brand } from "@/content/brand";
import { contact } from "@/content/contact";
import { features } from "@/content/features";

export const metadata: Metadata = { title: "Get in Touch" };

export default function ContactPage() {
  const channels = [
    contact.email && { label: "Email", value: contact.email, href: `mailto:${contact.email}`, icon: "mail" as const },
    contact.linkedin && { label: "LinkedIn", value: "View profile", href: contact.linkedin, icon: "link" as const },
  ].filter(Boolean) as { label: string; value: string; href: string; icon: "mail" | "link" }[];

  return (
    <>
      <PageIntro
        kicker="Get in Touch"
        title={
          <>
            Start a
            <br />
            <span className="text-gold-gradient">conversation.</span>
          </>
        }
        intro={<p>{contact.introduction}</p>}
      />
      <section className="mx-auto grid w-full max-w-[1600px] gap-10 px-6 pb-28 md:px-12 xl:px-20 lg:grid-cols-[1.2fr_1fr]">
        <div className="glass rounded-2xl border border-gold/20 p-6 md:p-10">
          <p className="kicker">Direct contact</p>
          {channels.length > 0 ? (
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {channels.map((c) => (
                <li key={c.label}>
                  <a href={c.href} target={c.icon === "link" ? "_blank" : undefined} rel="noopener noreferrer" className="group flex items-center gap-5 py-5">
                    <Icon name={c.icon} size={22} className="text-gold" />
                    <span className="meta w-24">{c.label}</span>
                    <span className="text-ivory group-hover:text-gold">{c.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-[15px] leading-relaxed text-silver">
              Contact channels will be published once they are approved.
            </p>
          )}
          <DraftBadge status={contact.status} className="mt-6" />
          <div className="mt-10 border-t border-line pt-6">
            <p className="text-sm text-ivory">{brand.name}</p>
            <p className="meta mt-1">{brand.positioning}</p>
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-line p-6 md:p-8">
            <p className="kicker mb-4">Conversation topics</p>
            <ul className="space-y-3">
              {contact.topics.map((t) => (
                <li key={t} className="flex gap-3 text-[15px] text-silver">
                  <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {features.aiAdvisor && (
            <Link href="/advisor" className="group flex items-center justify-between rounded-2xl border border-gold/30 p-6 transition-colors hover:border-gold/70 md:p-8">
              <span>
                <span className="kicker block">Prefer to start with a question?</span>
                <span className="mt-3 block font-display text-3xl font-medium text-ivory">Ask My AI Advisor</span>
              </span>
              <Icon name="arrow-right" size={22} className="text-gold transition-transform group-hover:translate-x-1.5" />
            </Link>
          )}
        </div>
      </section>
    </>
  );
}
