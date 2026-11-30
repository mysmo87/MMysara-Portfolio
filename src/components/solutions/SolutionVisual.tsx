import type { ReactNode } from "react";
import type { Domain, VisualMotif } from "@/content/types";

/**
 * Art-directed vector plates, one distinct composition per solution.
 * They stand in for licensed photography until imagery is sourced and
 * approved (see `visual.image` in content/solutions.ts).
 */

const GOLD = "#DFC18A";
const SILVER = "#AAB8CA";
const RED = "#E5484D";
const BLUE = "#3E7BFA";

const accentColors: Record<Domain["accent"], [string, string]> = {
  red: [RED, BLUE],
  blue: [BLUE, "#5A8BE0"],
  gold: [GOLD, BLUE],
};

// Deterministic pseudo-random generator so plates render identically on
// server and client.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const line = (op = 0.35) => ({ stroke: SILVER, strokeOpacity: op, strokeWidth: 1 });
const gold = (op = 0.95, w = 1.25) => ({ stroke: GOLD, strokeOpacity: op, strokeWidth: w });

function spectrumPath(peaks: [number, number, number][], baseline = 200, wobble = 0) {
  const pts: string[] = [];
  for (let x = 40; x <= 370; x += 2) {
    let y = 0;
    for (const [c, h, w] of peaks) y += h * Math.exp(-((x - c) ** 2) / (2 * w * w));
    y += Math.sin(x * 0.7 + wobble) * 1.2 + 2;
    pts.push(`${x},${(baseline - y).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}

function contourPath(cx: number, cy: number, base: number, phase: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    const r = base + 9 * Math.sin(3 * t + phase) + 5 * Math.sin(5 * t + phase * 1.7);
    pts.push(`${(cx + r * 1.5 * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`);
  }
  return `M${pts.join(" L")}Z`;
}

const iso = (x: number, y: number, z = 0) => {
  const k = 17;
  return [200 + (x - y) * k * 0.866, 70 + (x + y) * k * 0.5 - z] as const;
};

const motifs: Record<VisualMotif, () => ReactNode> = {
  "case-network": () => {
    const n = [[70, 72], [150, 48], [232, 92], [322, 58], [108, 162], [200, 172], [302, 150], [258, 210]];
    const edges = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [0, 2], [2, 5], [5, 6], [3, 6], [6, 7], [1, 4]];
    const hl = new Set(["0-2", "2-5", "5-6"]);
    const hot = new Set([0, 2, 5, 6]);
    return (
      <>
        {edges.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]}
            {...(hl.has(`${a}-${b}`) ? gold(0.9) : line(0.28))} />
        ))}
        {n.map(([x, y], i) => (
          <g key={i}>
            <rect x={x - 13} y={y - 8} width={26} height={16} fill="#0a1424"
              {...(hot.has(i) ? gold(0.95, 1) : line(0.5))} />
            <line x1={x - 7} y1={y - 2} x2={x + 7} y2={y - 2} {...(hot.has(i) ? gold(0.6, 1) : line(0.35))} />
            <line x1={x - 7} y1={y + 3} x2={x + 3} y2={y + 3} {...line(0.3)} />
          </g>
        ))}
      </>
    );
  },

  "evidence-timeline": () => {
    const frags = [[40, 40], [92, 62], [48, 112], [104, 138], [36, 182], [96, 200]];
    const nodes = [190, 230, 270, 310, 350];
    return (
      <>
        <line x1={170} y1={150} x2={380} y2={150} {...line(0.5)} />
        {Array.from({ length: 22 }, (_, i) => (
          <line key={i} x1={170 + i * 10} y1={147} x2={170 + i * 10} y2={153} {...line(0.3)} />
        ))}
        {frags.map(([x, y], i) => {
          const target = nodes[i % nodes.length];
          return (
            <g key={i}>
              <path d={`M${x + 26} ${y + 14} Q ${150} ${y + 10}, ${target} 150`} {...(i % 2 ? line(0.22) : gold(0.55, 1))} />
              {i % 3 === 0 ? (
                <path d={`M${x} ${y} h18 l8 8 v20 h-26 Z M${x + 18} ${y} v8 h8`} fill="#0a1424" {...line(0.55)} />
              ) : i % 3 === 1 ? (
                <g>
                  <rect x={x} y={y} width={28} height={22} fill="#0a1424" {...line(0.55)} />
                  <path d={`M${x + 3} ${y + 18} l7 -8 l6 5 l4 -4 l5 7`} {...line(0.45)} />
                </g>
              ) : (
                <path d={`M${x} ${y} h28 v16 h-18 l-6 6 v-6 h-4 Z`} fill="#0a1424" {...line(0.55)} />
              )}
            </g>
          );
        })}
        {nodes.map((x, i) => (
          <circle key={x} cx={x} cy={150} r={i === 2 ? 5 : 3.5} fill="#0a1424" {...gold(0.95, 1.2)} />
        ))}
      </>
    );
  },

  "protective-shield": () => {
    const r = rng(7);
    const dots = Array.from({ length: 46 }, () => [20 + r() * 360, 20 + r() * 210]);
    const inside = (x: number, y: number) => Math.abs(x - 200) < 52 && y > 70 && y < 190;
    return (
      <>
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.4} fill={inside(x, y) ? GOLD : SILVER}
            fillOpacity={inside(x, y) ? 0.8 : 0.25} />
        ))}
        <path d="M200 40 L276 68 V126 C276 172 244 202 200 216 C156 202 124 172 124 126 V68 Z" fill="#0a1424" fillOpacity={0.6} {...gold(0.95, 1.3)} />
        <path d="M200 68 L252 87 V128 C252 160 230 181 200 191 C170 181 148 160 148 128 V87 Z" fill="none" {...line(0.45)} />
        <path d="M200 96 L226 106 V130 C226 147 215 158 200 163 C185 158 174 147 174 130 V106 Z" fill="none" {...gold(0.6, 1)} />
        <circle cx={200} cy={130} r={3} fill={GOLD} />
      </>
    );
  },

  "transaction-flow": () => {
    const cols = [80, 200, 320];
    const rows = [56, 92, 128, 164, 200];
    const links = [[0, 0, 1, 1], [0, 1, 1, 3], [0, 3, 1, 2], [0, 4, 1, 4], [1, 0, 2, 2], [1, 2, 2, 0], [1, 4, 2, 3], [0, 2, 1, 0]];
    const chain = [[0, 1, 1, 3], [1, 3, 2, 1]];
    return (
      <>
        {rows.map((y) => (
          <line key={y} x1={40} y1={y} x2={360} y2={y} {...line(0.08)} />
        ))}
        {links.map(([c1, r1, c2, r2], i) => (
          <path key={i} d={`M${cols[c1]} ${rows[r1]} C ${cols[c1] + 60} ${rows[r1]}, ${cols[c2] - 60} ${rows[r2]}, ${cols[c2]} ${rows[r2]}`} {...line(0.25)} fill="none" />
        ))}
        {chain.map(([c1, r1, c2, r2], i) => (
          <path key={`c${i}`} d={`M${cols[c1]} ${rows[r1]} C ${cols[c1] + 60} ${rows[r1]}, ${cols[c2] - 60} ${rows[r2]}, ${cols[c2]} ${rows[r2]}`} {...gold(0.95, 1.4)} fill="none" />
        ))}
        {cols.map((x, ci) =>
          rows.map((y, ri) => {
            const hot = (ci === 0 && ri === 1) || (ci === 1 && ri === 3) || (ci === 2 && ri === 1);
            return hot ? (
              <rect key={`${ci}-${ri}`} x={x - 5} y={y - 5} width={10} height={10} transform={`rotate(45 ${x} ${y})`} fill="#0a1424" {...gold(1, 1.3)} />
            ) : (
              <circle key={`${ci}-${ri}`} cx={x} cy={y} r={3.2} fill="#0a1424" {...line(0.55)} />
            );
          }),
        )}
      </>
    );
  },

  spectra: () => {
    const centers = [90, 140, 205, 260, 320];
    return (
      <>
        <line x1={40} y1={200} x2={370} y2={200} {...line(0.5)} />
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={40 + i * 30} y1={200} x2={40 + i * 30} y2={205} {...line(0.4)} />
        ))}
        {centers.map((c) => (
          <line key={c} x1={c} y1={40} x2={c} y2={200} {...gold(0.3, 1)} strokeDasharray="2 4" />
        ))}
        <path d={spectrumPath([[90, 58, 4], [140, 112, 3], [175, 30, 4], [205, 82, 5], [260, 132, 3], [320, 50, 4]], 200, 1.3)} fill="none" {...line(0.6)} />
        <path d={spectrumPath([[90, 70, 4], [140, 128, 3], [205, 74, 5], [260, 120, 3], [320, 62, 4]], 200, 0)} fill="none" {...gold(0.95, 1.3)} />
      </>
    );
  },

  "road-risk": () => (
    <>
      <line x1={0} y1={100} x2={400} y2={100} {...line(0.15)} />
      <path d="M20 250 L238 100 M420 250 L262 100" fill="none" {...line(0.55)} />
      <path d="M230 250 L249 100" fill="none" {...gold(0.7, 1.2)} strokeDasharray="10 9" />
      <path d="M0 190 C 60 186, 90 150, 140 158 S 220 196, 270 150 S 350 120, 400 132" fill="none" {...line(0.4)} />
      <path d="M140 158 C 175 166, 220 196, 270 150" fill="none" stroke={RED} strokeOpacity={0.9} strokeWidth={1.6} />
      {[[60, 200], [118, 168], [175, 186], [215, 190], [250, 166], [330, 128]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i > 1 && i < 5 ? 4 : 3} fill="#0a1424"
          stroke={i > 1 && i < 5 ? RED : SILVER} strokeOpacity={i > 1 && i < 5 ? 1 : 0.5} strokeWidth={1.2} />
      ))}
    </>
  ),

  "readiness-dial": () => {
    const cx = 200;
    const cy = 128;
    const seg = (r: number, a0: number, a1: number) => {
      const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const [x0, y0] = p(a0);
      const [x1, y1] = p(a1);
      return `M${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    };
    const start = Math.PI * 0.75;
    const span = Math.PI * 1.5;
    return (
      <>
        {Array.from({ length: 37 }, (_, i) => {
          const a = start + (span * i) / 36;
          const r0 = i % 6 === 0 ? 96 : 100;
          return <line key={i} x1={cx + r0 * Math.cos(a)} y1={cy + r0 * Math.sin(a)} x2={cx + 106 * Math.cos(a)} y2={cy + 106 * Math.sin(a)} {...line(i % 6 === 0 ? 0.6 : 0.3)} />;
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const a0 = start + (span * i) / 12 + 0.03;
          const a1 = start + (span * (i + 1)) / 12 - 0.03;
          return <path key={i} d={seg(84, a0, a1)} fill="none" {...(i < 9 ? gold(0.95, 3) : line(0.35))} strokeWidth={3} />;
        })}
        <path d={seg(62, start, start + span)} fill="none" {...line(0.25)} />
        <path d={seg(62, start, start + span * 0.62)} fill="none" {...gold(0.7, 1.4)} />
        <circle cx={cx} cy={cy} r={40} fill="none" {...line(0.2)} />
        <path d={`M${cx - 8} ${cy} h16 M${cx} ${cy - 8} v16`} {...gold(0.9, 1)} />
      </>
    );
  },

  "ghost-grid": () => {
    const buildings = [[56, 90, 84, 126], [158, 118, 92, 98], [268, 74, 82, 142]];
    const ghosts = new Set(["0-2-1", "1-1-2", "2-3-0", "2-4-2", "1-2-0"]);
    return (
      <>
        <line x1={20} y1={216} x2={380} y2={216} {...line(0.5)} />
        {buildings.map(([x, y, w, h], b) => (
          <g key={b}>
            <rect x={x} y={y} width={w} height={h} fill="#0a1424" {...line(0.5)} />
            {Array.from({ length: Math.floor((h - 16) / 22) }, (_, r) =>
              Array.from({ length: 3 }, (_, c) => {
                const ghost = ghosts.has(`${b}-${r}-${c}`);
                return (
                  <rect key={`${r}-${c}`} x={x + 12 + c * ((w - 24) / 3)} y={y + 12 + r * 22} width={(w - 24) / 3 - 8} height={12}
                    fill={ghost ? "none" : SILVER} fillOpacity={ghost ? 0 : 0.12}
                    {...(ghost ? gold(0.95, 1) : line(0.35))} strokeDasharray={ghost ? "2 2" : undefined} />
                );
              }),
            )}
          </g>
        ))}
      </>
    );
  },

  "gate-lanes": () => {
    const bottoms = [40, 130, 220, 310, 400];
    const tops = [150, 180, 210, 240, 270];
    const r = rng(11);
    return (
      <>
        {bottoms.map((b, i) => (
          <line key={i} x1={b} y1={250} x2={tops[i]} y2={50} {...line(0.4)} />
        ))}
        <line x1={20} y1={140} x2={380} y2={140} {...gold(0.95, 1.4)} />
        <rect x={20} y={134} width={360} height={12} fill={GOLD} fillOpacity={0.06} />
        {bottoms.slice(0, -1).map((b, i) => {
          const x = (b + bottoms[i + 1]) / 2;
          return <rect key={i} x={x - 2 - (x - 200) * 0.18} y={128} width={4} height={24} fill={GOLD} fillOpacity={0.8} />;
        })}
        {Array.from({ length: 16 }, (_, i) => {
          const lane = i % 4;
          const t = 0.15 + r() * 0.8;
          const y = 250 - t * 200;
          const left = bottoms[lane] + (tops[lane] - bottoms[lane]) * t;
          const right = bottoms[lane + 1] + (tops[lane + 1] - bottoms[lane + 1]) * t;
          const passed = y < 140;
          return <circle key={i} cx={(left + right) / 2} cy={y} r={2.4 * (1.2 - t * 0.6)} fill={passed ? GOLD : SILVER} fillOpacity={passed ? 0.85 : 0.45} />;
        })}
      </>
    );
  },

  "flow-streams": () => (
    <>
      {Array.from({ length: 11 }, (_, i) => {
        const yl = 30 + i * 19;
        const yc = 112 + i * 2.6;
        const yr = 40 + ((i * 7) % 11) * 17;
        const hot = i === 3 || i === 6 || i === 8;
        return (
          <path key={i} d={`M0 ${yl} C 110 ${yl}, 120 ${yc}, 200 ${yc} S 300 ${yr}, 400 ${yr}`} fill="none" {...(hot ? gold(0.9, 1.3) : line(0.22))} />
        );
      })}
      <line x1={200} y1={92} x2={200} y2={106} {...gold(1, 2)} />
      <line x1={200} y1={146} x2={200} y2={160} {...gold(1, 2)} />
    </>
  ),

  "search-rings": () => {
    const r = rng(23);
    const cx = 250;
    const cy = 118;
    const dots = Array.from({ length: 70 }, () => [16 + r() * 368, 16 + r() * 218]);
    return (
      <>
        {dots.map(([x, y], i) => {
          const inRange = Math.hypot(x - cx, y - cy) < 78;
          return <circle key={i} cx={x} cy={y} r={inRange ? 2 : 1.5} fill={inRange ? GOLD : SILVER} fillOpacity={inRange ? 0.9 : 0.25} />;
        })}
        {[26, 52, 78].map((rad, i) => (
          <circle key={rad} cx={cx} cy={cy} r={rad} fill="none" {...gold(0.85 - i * 0.25, 1)} />
        ))}
        <path d={`M${cx - 96} ${cy} h60 M${cx + 36} ${cy} h60 M${cx} ${cy - 96} v60 M${cx} ${cy + 36} v60`} {...line(0.4)} />
      </>
    );
  },

  "twin-wireframe": () => {
    const N = 8;
    const grid: ReactNode[] = [];
    for (let i = 0; i <= N; i++) {
      const [ax, ay] = iso(i, 0);
      const [bx, by] = iso(i, N);
      const [cx, cy] = iso(0, i);
      const [dx, dy] = iso(N, i);
      grid.push(<line key={`a${i}`} x1={ax} y1={ay} x2={bx} y2={by} {...line(0.25)} />);
      grid.push(<line key={`b${i}`} x1={cx} y1={cy} x2={dx} y2={dy} {...line(0.25)} />);
    }
    const box = (x: number, y: number, h: number, hot: boolean, key: string) => {
      const p = [iso(x, y), iso(x + 1, y), iso(x + 1, y + 1), iso(x, y + 1)];
      const top = p.map(([px, py]) => `${px},${py - h}`).join(" ");
      const style = hot ? gold(0.95, 1.1) : line(0.55);
      return (
        <g key={key}>
          <polygon points={top} fill="#0a1424" {...style} />
          {[1, 2, 3].map((k) => (
            <line key={k} x1={p[k][0]} y1={p[k][1]} x2={p[k][0]} y2={p[k][1] - h} {...style} />
          ))}
          <polyline points={`${p[1][0]},${p[1][1]} ${p[2][0]},${p[2][1]} ${p[3][0]},${p[3][1]}`} fill="none" {...style} />
        </g>
      );
    };
    const [p0x, p0y] = iso(0.5, 6.5);
    const [p1x, p1y] = iso(3.5, 6.5);
    const [p2x, p2y] = iso(3.5, 2.5);
    const [p3x, p3y] = iso(7.5, 2.5);
    return (
      <>
        {grid}
        <polyline points={`${p0x},${p0y} ${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y}`} fill="none" {...gold(0.8, 1.3)} strokeDasharray="4 4" />
        {box(1, 1, 18, false, "b1")}
        {box(2, 1, 18, false, "b2")}
        {box(5, 4, 26, true, "b3")}
        {box(5, 5, 26, true, "b4")}
        {box(1, 4, 12, false, "b5")}
      </>
    );
  },

  "duration-bars": () => {
    const bars = [[60, 110], [80, 150], [70, 90], [100, 170], [60, 130], [90, 120]];
    return (
      <>
        <line x1={230} y1={36} x2={230} y2={214} {...gold(0.5, 1)} strokeDasharray="3 4" />
        {bars.map(([x, w], i) => {
          const y = 48 + i * 28;
          const hot = i === 3;
          return (
            <g key={i}>
              <rect x={x} y={y} width={w} height={10} fill={hot ? GOLD : SILVER} fillOpacity={hot ? 0.25 : 0.08} {...(hot ? gold(0.95, 1.1) : line(0.4))} />
              {hot && (
                <>
                  <line x1={x + w} y1={y + 5} x2={x + w + 70} y2={y + 5} {...gold(0.8, 1.1)} strokeDasharray="4 4" />
                  <path d={`M${x + w + 40} ${y - 4} v18 M${x + w + 70} ${y - 4} v18`} {...gold(0.9, 1.1)} />
                </>
              )}
            </g>
          );
        })}
        <line x1={40} y1={220} x2={370} y2={220} {...line(0.4)} />
      </>
    );
  },

  "wellbeing-curve": () => {
    const f = (x: number, off = 0) => 190 - 120 / (1 + Math.exp(-(x - 200) / 55)) + off;
    const upper: string[] = [];
    const lower: string[] = [];
    const mid: string[] = [];
    for (let x = 30; x <= 370; x += 5) {
      upper.push(`${x},${f(x, -14 - x * 0.03).toFixed(1)}`);
      lower.push(`${x},${f(x, 14 + x * 0.03).toFixed(1)}`);
      mid.push(`${x},${f(x).toFixed(1)}`);
    }
    return (
      <>
        <path d={`M${upper.join(" L")} L${lower.reverse().join(" L")} Z`} fill={GOLD} fillOpacity={0.07} />
        <path d={`M${mid.join(" L")}`} fill="none" {...gold(0.95, 1.4)} />
        {[70, 130, 190, 250, 310].map((x, i) => (
          <circle key={x} cx={x} cy={f(x)} r={i === 1 ? 4 : 2.6} fill="#0a1424" {...(i === 1 ? gold(1, 1.3) : line(0.7))} />
        ))}
        <circle cx={130} cy={f(130)} r={12} fill="none" {...gold(0.45, 1)} />
        <line x1={30} y1={214} x2={370} y2={214} {...line(0.4)} />
      </>
    );
  },

  "relationship-triangle": () => {
    const S: [number, number] = [108, 182];
    const V: [number, number] = [292, 182];
    const E: [number, number] = [200, 62];
    const outer = [[40, 90], [60, 226], [356, 96], [340, 228], [200, 230], [130, 40], [270, 36]];
    const mid = [(V[0] + E[0]) / 2, (V[1] + E[1]) / 2];
    return (
      <>
        {outer.map(([x, y], i) => {
          const t = [S, V, E][i % 3];
          return (
            <g key={i}>
              <line x1={x} y1={y} x2={t[0]} y2={t[1]} {...line(0.15)} />
              <circle cx={x} cy={y} r={3} fill="#0a1424" {...line(0.4)} />
            </g>
          );
        })}
        <line x1={S[0]} y1={S[1]} x2={V[0]} y2={V[1]} {...line(0.5)} />
        <line x1={S[0]} y1={S[1]} x2={E[0]} y2={E[1]} {...line(0.5)} />
        <line x1={V[0]} y1={V[1]} x2={E[0]} y2={E[1]} {...gold(0.95, 1.4)} strokeDasharray="5 4" />
        <rect x={mid[0] - 6} y={mid[1] - 6} width={12} height={12} transform={`rotate(45 ${mid[0]} ${mid[1]})`} fill="#0a1424" {...gold(1, 1.3)} />
        {[S, V, E].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={17} fill="#0a1424" {...(i === 0 ? line(0.7) : gold(0.95, 1.2))} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontFamily="monospace" fill={i === 0 ? SILVER : GOLD}>
              {["S", "V", "E"][i]}
            </text>
          </g>
        ))}
      </>
    );
  },

  "knowledge-pages": () => (
    <>
      <rect x={70} y={60} width={150} height={170} fill="#0a1424" {...line(0.3)} />
      <rect x={82} y={48} width={150} height={170} fill="#0a1424" {...line(0.4)} />
      <rect x={94} y={36} width={150} height={170} fill="#0b1628" {...line(0.6)} />
      {Array.from({ length: 10 }, (_, i) => {
        const y = 60 + i * 13;
        const w = [110, 96, 120, 80, 112, 100, 90, 118, 70, 104][i];
        const hot = i === 3 || i === 4;
        return <line key={i} x1={110} y1={y} x2={110 + w} y2={y} {...(hot ? gold(0.95, 2) : line(0.35))} strokeWidth={hot ? 2 : 1.5} />;
      })}
      <path d="M232 105 C 262 105, 262 120, 280 120" fill="none" {...gold(0.7, 1)} strokeDasharray="3 3" />
      <path d="M280 96 h86 v52 h-58 l-12 12 v-12 h-16 Z" fill="#0a1424" {...gold(0.95, 1.2)} />
      <line x1={294} y1={114} x2={350} y2={114} {...line(0.5)} />
      <line x1={294} y1={128} x2={330} y2={128} {...line(0.5)} />
      <line x1={334} y1={124} x2={334} y2={132} {...gold(1, 1.4)} />
    </>
  ),

  "flood-contours": () => (
    <>
      {[70, 56, 42, 28, 15].map((base, i) => (
        <path key={base} d={contourPath(170, 112, base, i * 0.6)} fill="none" {...(i === 2 ? gold(0.85, 1.2) : line(0.35 - i * 0.03))} />
      ))}
      <path d="M0 184 C 40 176, 80 192, 120 184 S 200 176, 240 184 S 320 192, 360 184 S 400 180, 400 180 V250 H0 Z" fill={BLUE} fillOpacity={0.14} />
      <path d="M0 184 C 40 176, 80 192, 120 184 S 200 176, 240 184 S 320 192, 360 184 S 400 180, 400 180" fill="none" stroke={BLUE} strokeOpacity={0.9} strokeWidth={1.4} />
      <path d="M0 200 C 50 194, 90 206, 140 200 S 230 194, 280 200 S 360 206, 400 198" fill="none" stroke={BLUE} strokeOpacity={0.35} strokeWidth={1} />
      <rect x={296} y={96} width={12} height={12} transform="rotate(45 302 102)" fill="#0a1424" {...gold(1, 1.3)} />
      <circle cx={302} cy={102} r={18} fill="none" {...gold(0.4, 1)} />
      <line x1={302} y1={120} x2={302} y2={180} {...gold(0.5, 1)} strokeDasharray="2 3" />
    </>
  ),
};

interface SolutionVisualProps {
  motif: VisualMotif;
  accent: Domain["accent"];
  seed: number;
  idPrefix: string;
  label: string;
  className?: string;
}

export function SolutionVisual({ motif, accent, seed, idPrefix, label, className = "" }: SolutionVisualProps) {
  const [a, b] = accentColors[accent];
  const r = rng(seed * 97 + 13);
  const g1 = { x: 260 + r() * 120, y: 30 + r() * 60 };
  const g2 = { x: 20 + r() * 140, y: 170 + r() * 60 };
  const id = (s: string) => `${idPrefix}-${s}`;
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role="img" aria-label={label}>
      <defs>
        <linearGradient id={id("bg")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1b30" />
          <stop offset="1" stopColor="#060c18" />
        </linearGradient>
        <radialGradient id={id("ga")}>
          <stop offset="0" stopColor={a} stopOpacity="0.42" />
          <stop offset="1" stopColor={a} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("gb")}>
          <stop offset="0" stopColor={b} stopOpacity="0.28" />
          <stop offset="1" stopColor={b} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("fade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.55" stopColor="#060c18" stopOpacity="0" />
          <stop offset="1" stopColor="#060c18" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill={`url(#${id("bg")})`} />
      <ellipse cx={g1.x} cy={g1.y} rx="170" ry="110" fill={`url(#${id("ga")})`} />
      <ellipse cx={g2.x} cy={g2.y} rx="150" ry="100" fill={`url(#${id("gb")})`} />
      <g stroke={SILVER} strokeOpacity="0.05" strokeWidth="1">
        {Array.from({ length: 21 }, (_, i) => (
          <line key={`v${i}`} x1={i * 20} y1="0" x2={i * 20} y2="250" />
        ))}
        {Array.from({ length: 13 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 20} x2="400" y2={i * 20} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {motifs[motif]()}
      </g>
      <rect width="400" height="250" fill={`url(#${id("fade")})`} />
    </svg>
  );
}
