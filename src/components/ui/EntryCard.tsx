import Link from "next/link";
import { Icon, type IconName } from "./Icon";

interface EntryCardProps {
  title: string;
  description: string;
  href: string;
  icon: IconName;
}

/** Primary entry point: line icon, title, one-line description, arrow. */
export function EntryCard({ title, description, href, icon }: EntryCardProps) {
  return (
    <Link href={href} className="lux-card group flex min-h-[240px] flex-col p-7 md:min-h-[270px] md:p-10">
      <Icon name={icon} size={52} strokeWidth={1.15} className="text-gold" />
      <h2 className="mt-7 text-[1.65rem] font-semibold tracking-[-0.015em] text-ivory md:text-[1.95rem]">
        {title}
      </h2>
      <div className="mt-3 flex flex-1 items-end justify-between gap-6">
        <p className="max-w-[30ch] text-[16px] leading-relaxed text-silver md:text-[17px]">{description}</p>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/70 text-ivory transition-[background-color,border-color,transform] duration-500 group-hover:translate-x-1 group-hover:border-gold group-hover:bg-gold/15">
          <Icon name="arrow-right" size={20} strokeWidth={1.4} />
        </span>
      </div>
    </Link>
  );
}
