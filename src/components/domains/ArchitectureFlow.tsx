"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { ArchLane, ArchNode, Architecture } from "@/content/domain-experience";
import { useReducedMotionAfterHydration } from "@/lib/reduced-motion";

const STEP_MS = 5200;
const VW = 1000;
const VH = 600;
const NODE_W = 172;
const NODE_H = 54;
const GOV_W = 250;
const widthOf = (lane: ArchLane) => (lane === "governance" ? GOV_W : NODE_W);

const LANES: { id: Exclude<ArchLane, "governance">; label: string; sub: string; x: number }[] = [
  { id: "sources", label: "Data sources", sub: "Lawful inputs", x: 108 },
  { id: "integration", label: "Integration", sub: "Layer 05", x: 304 },
  { id: "platform", label: "Secure platform", sub: "Layers 01–04", x: 500 },
  { id: "analytics", label: "AI & analytics", sub: "Layer 06", x: 696 },
  { id: "operations", label: "Operational use", sub: "People decide", x: 892 },
];

const LANE_NAME: Record<ArchLane, string> = {
  sources: "Data sources",
  integration: "Integration and data management (ecosystem layer 05)",
  platform: "Secure data platform (ecosystem layers 01 to 04)",
  analytics: "AI and advanced analytics (ecosystem layer 06)",
  operations: "Operational use",
  governance: "Governance and oversight, applied throughout",
};

interface Placed extends ArchNode {
  x: number;
  y: number;
}

/** Splits a label into at most two balanced lines. */
function wrap(label: string, max = 21): string[] {
  if (label.length <= max) return [label];
  const words = label.split(" ");
  let best: string[] = [label];
  let bestLen = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(...lines.map((l) => l.length));
    if (longest < bestLen) {
      best = lines;
      bestLen = longest;
    }
  }
  return best;
}

/** Font size that keeps the longest line inside the node. */
const fontFor = (lines: string[], width: number) => (Math.max(...lines.map((l) => l.length)) * 7.2 > width - 16 ? 11.5 : 13);

function layout(nodes: ArchNode[]): Placed[] {
  const placed: Placed[] = [];
  for (const lane of LANES) {
    const inLane = nodes.filter((n) => n.lane === lane.id);
    const top = 92;
    const bottom = 452;
    const gap = inLane.length > 1 ? Math.min(96, (bottom - top) / (inLane.length - 1)) : 0;
    const start = (top + bottom) / 2 - (gap * (inLane.length - 1)) / 2;
    inLane.forEach((n, i) => placed.push({ ...n, x: lane.x, y: start + i * gap }));
  }
  // Governance boxes spread evenly inside the band, clear of its label.
  const gov = nodes.filter((n) => n.lane === "governance");
  const left = 300;
  const right = VW - 60 - GOV_W / 2;
  gov.forEach((n, i) => {
    const x = gov.length === 1 ? (left + right) / 2 : left + ((right - left) * i) / (gov.length - 1);
    placed.push({ ...n, x, y: 552 });
  });
  return placed;
}

function flowPath(a: Placed, b: Placed): string {
  if (Math.abs(a.x - b.x) < 1) {
    const down = b.y > a.y;
    const y1 = a.y + (down ? NODE_H / 2 : -NODE_H / 2);
    const y2 = b.y + (down ? -NODE_H / 2 : NODE_H / 2);
    return `M ${a.x} ${y1} L ${b.x} ${y2}`;
  }
  const x1 = a.x + NODE_W / 2;
  const x2 = b.x - NODE_W / 2;
  const mid = (x1 + x2) / 2;
  return `M ${x1} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${x2} ${b.y}`;
}

export function ArchitectureFlow({
  architecture,
  solutionNames,
  autoplay = true,
}: {
  architecture: Architecture;
  solutionNames: Record<string, string>;
  autoplay?: boolean;
}) {
  const reduce = useReducedMotionAfterHydration();
  const placed = useMemo(() => layout(architecture.nodes), [architecture.nodes]);
  const byId = useMemo(() => Object.fromEntries(placed.map((n) => [n.id, n])), [placed]);
  const steps = architecture.steps;
  const [step, setStep] = useState(0);
  // "auto" plays on its own when shown, unless the visitor prefers reduced motion.
  const [mode, setMode] = useState<"auto" | "playing" | "paused">("auto");
  const playing = mode === "playing" || (mode === "auto" && autoplay && !reduce);
  const setPlaying = (on: boolean) => setMode(on ? "playing" : "paused");
  const [selected, setSelected] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!playing) return;
    timer.current = setTimeout(() => {
      setStep((s) => {
        if (s >= steps.length - 1) {
          setMode("paused");
          return s;
        }
        return s + 1;
      });
    }, STEP_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [playing, step, steps.length]);

  const go = useCallback(
    (i: number) => {
      setMode("paused");
      setStep(Math.max(0, Math.min(steps.length - 1, i)));
    },
    [steps.length],
  );

  const togglePlay = () => {
    if (playing) return setPlaying(false);
    if (step >= steps.length - 1) setStep(0);
    setPlaying(true);
  };

  const current = steps[step];
  const activeNodes = new Set(current.nodes);
  const activeFlows = new Set(current.flows);
  const chosen = selected ? byId[selected] : null;

  const choose = (id: string) => {
    setPlaying(false);
    setSelected((s) => (s === id ? null : id));
  };
  const onNodeKey = (e: KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step narrative and controls */}
      <div className="flex flex-col gap-5 rounded-2xl border border-line bg-navy/25 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div aria-live="polite" className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-gold">
            Step {step + 1} of {steps.length} · {current.title}
          </p>
          <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-ivory/90">{current.body}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2" role="group" aria-label="Diagram controls">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="rounded-full border border-line px-3 py-2 text-sm text-silver transition-colors hover:border-gold/50 hover:text-ivory disabled:opacity-40" aria-label="Previous step">
            ‹
          </button>
          <button type="button" onClick={togglePlay} className="min-w-[92px] rounded-full border border-gold/50 px-4 py-2 text-sm text-gold transition-colors hover:bg-gold/10" aria-label={playing ? "Pause" : step >= steps.length - 1 ? "Replay" : "Play"}>
            {playing ? "Pause" : step >= steps.length - 1 ? "Replay" : "Play"}
          </button>
          <button type="button" onClick={() => go(step + 1)} disabled={step === steps.length - 1} className="rounded-full border border-line px-3 py-2 text-sm text-silver transition-colors hover:border-gold/50 hover:text-ivory disabled:opacity-40" aria-label="Next step">
            ›
          </button>
        </div>
      </div>
      <ol className="flex flex-wrap gap-2" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === step ? "step" : undefined}
              className={`rounded-full border px-3 py-1.5 text-[12px] transition-colors ${i === step ? "border-gold/70 bg-gold/10 text-ivory" : "border-line text-muted hover:text-silver"}`}
            >
              <span className="font-mono text-[10px] text-gold/80">{String(i + 1).padStart(2, "0")}</span> {s.title}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        {/* Wide screens: the diagram */}
        <div className="hidden overflow-hidden rounded-2xl border border-line bg-abyss/40 md:block">
          <svg viewBox={`0 0 ${VW} ${VH}`} className="h-auto w-full" role="group" aria-label={`${architecture.title} diagram`}>
            <defs>
              <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
              </marker>
            </defs>
            {LANES.map((l) => (
              <g key={l.id}>
                <text x={l.x} y={30} textAnchor="middle" className="fill-ivory" style={{ fontSize: 14, fontWeight: 500 }}>
                  {l.label}
                </text>
                <text x={l.x} y={48} textAnchor="middle" className="fill-[#8190a5]" style={{ fontSize: 11, letterSpacing: "0.12em" }}>
                  {l.sub.toUpperCase()}
                </text>
                <line x1={l.x} x2={l.x} y1={60} y2={480} stroke="rgb(170 184 202 / 0.07)" strokeDasharray="2 6" />
              </g>
            ))}
            <rect x={24} y={500} width={VW - 48} height={86} rx={14} fill="rgb(223 193 138 / 0.04)" stroke="rgb(223 193 138 / 0.25)" strokeDasharray="4 6" />
            <text x={40} y={520} className="fill-[#dfc18a]" style={{ fontSize: 11, letterSpacing: "0.14em" }}>
              GOVERNANCE · APPLIED THROUGHOUT
            </text>

            {architecture.flows.map((f) => {
              const a = byId[f.from];
              const b = byId[f.to];
              if (!a || !b) return null;
              const key = `${f.from}>${f.to}`;
              const on = activeFlows.has(key);
              return (
                <path
                  key={key}
                  d={flowPath(a, b)}
                  fill="none"
                  stroke={on ? "#dfc18a" : "rgb(170 184 202 / 0.22)"}
                  strokeWidth={on ? 2 : 1.2}
                  markerEnd="url(#arch-arrow)"
                  className={on && !reduce ? "arch-flow-on text-[#dfc18a]" : on ? "text-[#dfc18a]" : "text-[#5d6b80]"}
                  style={{ transition: "stroke 0.5s, stroke-width 0.5s" }}
                />
              );
            })}

            {placed.map((n) => {
              const on = activeNodes.has(n.id);
              const isSel = selected === n.id;
              const w = widthOf(n.lane);
              const lines = wrap(n.label, n.lane === "governance" ? 30 : 21);
              return (
                <g
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${n.label}. ${LANE_NAME[n.lane]}. ${isSel ? "Selected." : "Select for details."}`}
                  aria-pressed={isSel}
                  onClick={() => choose(n.id)}
                  onKeyDown={(e) => onNodeKey(e, n.id)}
                  className="cursor-pointer focus:outline-none"
                  style={{ opacity: on || isSel ? 1 : 0.42, transition: "opacity 0.5s" }}
                >
                  <rect
                    x={n.x - w / 2}
                    y={n.y - NODE_H / 2}
                    width={w}
                    height={NODE_H}
                    rx={12}
                    fill={on ? "rgb(223 193 138 / 0.12)" : "rgb(16 28 48 / 0.85)"}
                    stroke={isSel ? "#f6e3b8" : on ? "#dfc18a" : "rgb(170 184 202 / 0.25)"}
                    strokeWidth={isSel ? 2 : 1.2}
                    style={{ transition: "fill 0.5s, stroke 0.5s" }}
                  />
                  <text x={n.x} y={n.y + (lines.length === 1 ? 5 : -3)} textAnchor="middle" className="fill-[#f5f7fa]" style={{ fontSize: fontFor(lines, w) }}>
                    {lines.map((line, i) => (
                      <tspan key={line} x={n.x} dy={i === 0 ? 0 : 16}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Small screens: the same flow as a stacked list */}
        <ol className="space-y-4 md:hidden" aria-label={`${architecture.title}, by stage`}>
          {[...LANES.map((l) => l.id), "governance" as const].map((laneId) => (
            <li key={laneId}>
              <p className="meta mb-2">{LANE_NAME[laneId]}</p>
              <div className="flex flex-wrap gap-2">
                {architecture.nodes
                  .filter((n) => n.lane === laneId)
                  .map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => choose(n.id)}
                      aria-pressed={selected === n.id}
                      className={`rounded-xl border px-3 py-2 text-left text-[13px] transition-colors ${activeNodes.has(n.id) ? "border-gold/70 bg-gold/10 text-ivory" : "border-line text-muted"} ${selected === n.id ? "ring-1 ring-gold" : ""}`}
                    >
                      {n.label}
                    </button>
                  ))}
              </div>
            </li>
          ))}
        </ol>

        {/* Detail panel */}
        <aside className="rounded-2xl border border-line bg-navy/25 p-5" aria-live="polite">
          {chosen ? (
            <>
              <p className="meta">{LANE_NAME[chosen.lane]}</p>
              <h4 className="mt-2 font-display text-xl font-medium text-ivory">{chosen.label}</h4>
              <p className="mt-3 text-sm leading-relaxed text-silver">{chosen.detail}</p>
              {chosen.solutions && chosen.solutions.length > 0 && (
                <div className="mt-4">
                  <p className="meta mb-2">Related solutions</p>
                  <ul className="space-y-1.5">
                    {chosen.solutions.map((slug) => (
                      <li key={slug}>
                        <Link href={`/solutions/${slug}`} className="text-sm text-gold underline-offset-4 hover:underline">
                          {solutionNames[slug] ?? slug}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <button type="button" onClick={() => setSelected(null)} className="mt-5 text-[12px] text-muted hover:text-silver">
                Clear selection
              </button>
            </>
          ) : (
            <>
              <p className="meta">Explore the components</p>
              <p className="mt-3 text-sm leading-relaxed text-silver">
                Select any component to see what it does and which solutions it serves. The diagram is vendor-neutral; its layers match the
                Technology Ecosystem.
              </p>
              <Link href="/ecosystem" className="mt-4 inline-block text-sm text-gold underline-offset-4 hover:underline">
                View the Technology Ecosystem
              </Link>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
