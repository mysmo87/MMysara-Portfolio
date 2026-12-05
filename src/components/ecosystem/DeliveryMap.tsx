"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import type { DeliveryRegion } from "@/content/types";
import { useReducedMotionAfterHydration } from "@/lib/reduced-motion";
import worldDots from "@/content/generated/world-dots.json";

interface Props {
  regions: DeliveryRegion[];
  note: string;
}

type Dot = [number, number, string];

export function DeliveryMap({ regions, note }: Props) {
  const reduce = useReducedMotion();
  // The pulsing marker is rendered, so it waits for hydration (src/lib/reduced-motion.ts).
  const reduceRendered = useReducedMotionAfterHydration();
  const [selectedId, setSelectedId] = useState(regions[0]?.id ?? "");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const selected = regions.find((r) => r.id === selectedId) ?? regions[0];
  const focusId = hoverId ?? selectedId;

  const groups = useMemo(() => {
    const byCountry = new Map<string, DeliveryRegion>();
    for (const r of regions) for (const c of r.countries) byCountry.set(c, r);
    const inBounds = ([x, y]: Dot, b: DeliveryRegion["bounds"]) =>
      !b ||
      ((b.minX ?? -Infinity) <= x && x <= (b.maxX ?? Infinity) && (b.minY ?? -Infinity) <= y && y <= (b.maxY ?? Infinity));
    const out: Record<string, Dot[]> = { __other: [] };
    for (const dot of worldDots.dots as Dot[]) {
      const region = byCountry.get(dot[2]);
      const key = region && inBounds(dot, region.bounds) ? region.id : "__other";
      (out[key] ??= []).push(dot);
    }
    return out;
  }, [regions]);

  const { width, height } = worldDots;

  return (
    <div className="grid gap-10 xl:grid-cols-[1.7fr_1fr] xl:gap-12">
      <div>
        <div className="relative rounded-2xl border border-line bg-abyss/40 p-3 md:p-6">
          <div className="relative">
            <svg viewBox={`0 0 ${width} ${height}`} className="block h-auto w-full" role="img" aria-label="World map showing potential delivery regions">
              <g fill="#AAB8CA" fillOpacity={0.16}>
                {groups.__other.map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={1.7} />
                ))}
              </g>
              {regions.map((r) => {
                const active = r.id === focusId;
                return (
                  <g
                    key={r.id}
                    fill={active ? "#DFC18A" : "#AAB8CA"}
                    fillOpacity={active ? 0.95 : 0.45}
                    className="cursor-pointer transition-[fill,fill-opacity] duration-500"
                    onClick={() => setSelectedId(r.id)}
                    onMouseEnter={() => setHoverId(r.id)}
                    onMouseLeave={() => setHoverId(null)}
                  >
                    {(groups[r.id] ?? []).map(([x, y], i) => (
                      <circle key={i} cx={x} cy={y} r={active ? 2.1 : 1.9} />
                    ))}
                  </g>
                );
              })}
            </svg>

            {/* Region markers (HTML for keyboard and screen reader access) */}
            {regions.map((r) => {
              const active = r.id === selectedId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  onMouseEnter={() => setHoverId(r.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onFocus={() => setHoverId(r.id)}
                  onBlur={() => setHoverId(null)}
                  aria-pressed={active}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${(r.label.x / width) * 100}%`, top: `${(r.label.y / height) * 100}%` }}
                >
                  <span className="relative flex h-4 w-4 items-center justify-center">
                    {active && !reduceRendered && (
                      <span className="absolute inset-0 animate-ping rounded-full bg-gold/40 [animation-duration:2.4s]" />
                    )}
                    <span className={`h-2.5 w-2.5 rotate-45 border ${active ? "border-gold bg-gold" : "border-gold/70 bg-midnight group-hover:bg-gold/60"}`} />
                  </span>
                  <span
                    className={`absolute left-1/2 top-full mt-1.5 hidden -translate-x-1/2 whitespace-nowrap bg-abyss/80 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.16em] md:block ${
                      active ? "text-gold" : "text-silver group-hover:text-ivory"
                    }`}
                  >
                    {r.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">{note}</p>
      </div>

      <div className="flex flex-col gap-6">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-1" aria-label="Regions">
          {regions.map((r, i) => {
            const active = r.id === selectedId;
            return (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(r.id)}
                  onMouseEnter={() => setHoverId(r.id)}
                  onMouseLeave={() => setHoverId(null)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                    active ? "border-gold/60 bg-gold/[0.07] text-ivory" : "border-line text-silver hover:border-gold/40 hover:text-ivory"
                  }`}
                >
                  <span className="font-mono text-[10px] tracking-[0.18em] text-gold/80">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {r.name}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="glass min-h-[300px] rounded-2xl border border-gold/20 p-6 md:p-7" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected.id}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="kicker">Potential delivery coverage</p>
              <h2 className="mt-3 font-display text-4xl font-medium text-ivory">{selected.name}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-silver">{selected.summary}</p>
              <ul className="mt-6 space-y-2.5">
                {selected.capabilities.map((c) => (
                  <li key={c} className="flex gap-3 text-sm leading-relaxed text-silver">
                    <span aria-hidden="true" className="mt-[0.65em] h-1 w-1 shrink-0 rotate-45 bg-gold/70" />
                    {c}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
