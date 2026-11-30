"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/ecosystem", label: "Technology Ecosystem", number: "A" },
  { href: "/ecosystem/delivery-network", label: "Global Delivery Network", number: "B" },
];

/** Switches between the two halves of the ecosystem experience. */
export function EcosystemTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Ecosystem views" className="flex overflow-hidden rounded-full border border-line">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors md:px-5 ${
              active ? "bg-gold/[0.08] text-ivory" : "text-muted hover:text-silver"
            }`}
          >
            <span className={`font-mono text-[10px] tracking-[0.2em] ${active ? "text-gold" : "text-muted"}`}>
              {t.number}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
