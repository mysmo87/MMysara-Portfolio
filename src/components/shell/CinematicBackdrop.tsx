"use client";

import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";

/**
 * Full-screen atmospheric background: a defocused red and blue emergency
 * light bar in night haze, reflected on a dark, wet road surface. Built from
 * layered gradients so it loads instantly and never competes with content.
 * Movement is slow and is disabled for visitors who prefer reduced motion.
 */

const RED = "229 72 77";
const BLUE = "62 140 255";
const CYAN = "170 215 255";
const PINK = "255 196 200";
const WARM = "246 227 184";

const grain =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/** Absolutely positioned element centred on (left, top). */
const at = (
  left: string,
  top: string,
  width: string,
  height: string,
  { rotate, ...extra }: CSSProperties & { rotate?: string } = {},
): CSSProperties => ({
  position: "absolute",
  left,
  top,
  width,
  height,
  transform: `translate(-50%, -50%)${rotate ? ` rotate(${rotate})` : ""}`,
  ...extra,
});

const glow = (rgb: string, a: number) =>
  `radial-gradient(closest-side, rgb(${rgb} / ${a}) 0%, rgb(${rgb} / ${a * 0.4}) 50%, transparent 100%)`;

/** Motion-blurred light: a bright core fading into the light's colour. */
const streak = (core: string, color: string) =>
  `linear-gradient(90deg, transparent 0%, rgb(${color} / 0.5) 14%, rgb(${color} / 0.95) 32%, rgb(${core} / 1) 50%, rgb(${color} / 0.95) 68%, rgb(${color} / 0.5) 86%, transparent 100%)`;

export function CinematicBackdrop() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-midnight">
      {/* Night sky and haze */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(95% 75% at 80% 32%, #1b2e4d 0%, #102038 36%, #0a1527 62%, #080f1d 86%)",
        }}
      />

      <div
        className="absolute inset-0 transition-opacity duration-[1400ms] ease-out"
        style={{ opacity: isHome ? 1 : 0.4 }}
      >
        {/* Haze above the horizon */}
        <div style={at("76%", "55%", "72vw", "28vw", { background: glow("70 100 150", 0.32), filter: "blur(34px)" })} />

        {/* Emergency light bar, angled slightly for perspective */}
        <div className="anim-drift absolute inset-0">
          <div className="anim-beacon-red" style={at("78%", "60%", "34vw", "11vw", { background: glow(RED, 0.5), filter: "blur(34px)" })} />
          <div className="anim-beacon-blue" style={at("94%", "55%", "34vw", "12vw", { background: glow(BLUE, 0.55), filter: "blur(38px)" })} />

          <div
            className="anim-beacon-red"
            style={at("78%", "60%", "15vw", "1.35vw", {
              background: streak(PINK, RED),
              borderRadius: "9999px",
              filter: "blur(3.5px) brightness(1.15)",
              rotate: "-5deg",
            })}
          />
          <div
            style={at("68.6%", "61.6%", "6vw", "0.8vw", {
              background: streak("225 170 255", "170 90 210"),
              borderRadius: "9999px",
              filter: "blur(6px)",
              opacity: 0.55,
              rotate: "-5deg",
            })}
          />
          <div
            className="anim-beacon-blue"
            style={at("94.5%", "55%", "14vw", "1.6vw", {
              background: streak(CYAN, BLUE),
              borderRadius: "9999px",
              filter: "blur(3.5px) brightness(1.15)",
              rotate: "-5deg",
            })}
          />
          {/* Secondary, more distant lights */}
          <div
            className="anim-beacon-red"
            style={at("86%", "52%", "9vw", "0.5vw", { background: streak(PINK, RED), borderRadius: "9999px", filter: "blur(8px)", opacity: 0.35, rotate: "-5deg" })}
          />
          <div
            className="anim-beacon-blue"
            style={at("101%", "49%", "8vw", "0.6vw", { background: streak(CYAN, BLUE), borderRadius: "9999px", filter: "blur(8px)", opacity: 0.4, rotate: "-5deg" })}
          />
        </div>

        {/* Wet road surface */}
        <div
          className="absolute inset-x-0 bottom-0 top-[58%] overflow-hidden"
          style={{
            maskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
            WebkitMaskImage: "linear-gradient(180deg, transparent 0%, #000 22%)",
          }}
        >
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(180deg, rgb(12 22 40 / 0) 0%, rgb(9 17 31 / 0.6) 35%, #070d19 100%)" }}
          />
          {/* Vertical reflections of the light bar */}
          <div
            className="anim-beacon-red absolute"
            style={{
              left: "71%",
              top: "-6%",
              width: "13vw",
              height: "80%",
              background: `linear-gradient(180deg, rgb(${RED} / 0.42) 0%, rgb(${RED} / 0.14) 50%, transparent 100%)`,
              filter: "blur(22px)",
            }}
          />
          <div
            className="anim-beacon-blue absolute"
            style={{
              left: "87%",
              top: "-8%",
              width: "15vw",
              height: "85%",
              background: `linear-gradient(180deg, rgb(${BLUE} / 0.45) 0%, rgb(${BLUE} / 0.14) 50%, transparent 100%)`,
              filter: "blur(24px)",
            }}
          />
          {/* Ripples breaking up the reflections */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "repeating-linear-gradient(180deg, rgb(8 15 29 / 0) 0px, rgb(8 15 29 / 0) 3px, rgb(8 15 29 / 0.55) 4px, rgb(8 15 29 / 0) 6px)",
            }}
          />
          {/* Road markings catching the light */}
          <div
            className="anim-beacon-red absolute"
            style={{
              left: "58%",
              top: "60%",
              width: "44vw",
              height: "2px",
              background: `linear-gradient(90deg, transparent, rgb(${RED} / 0.6) 40%, rgb(${RED} / 0.2) 80%, transparent)`,
              transform: "rotate(-9deg)",
              filter: "blur(1.5px)",
            }}
          />
          <div
            className="anim-beacon-blue absolute"
            style={{
              left: "68%",
              top: "46%",
              width: "36vw",
              height: "2px",
              background: `linear-gradient(90deg, transparent, rgb(${BLUE} / 0.55) 45%, rgb(${BLUE} / 0.2) 85%, transparent)`,
              transform: "rotate(-11deg)",
              filter: "blur(1.5px)",
            }}
          />
          {/* Warm reflections beneath the content */}
          {["14%", "33%", "50%"].map((left, i) => (
            <div
              key={left}
              style={at(left, `${62 + i * 5}%`, "12vw", "2.2vw", { background: glow(WARM, 0.16), filter: "blur(10px)" })}
            />
          ))}
        </div>
      </div>

      {/* Film grain */}
      <div className="absolute inset-0 opacity-[0.06] mix-blend-overlay" style={{ backgroundImage: grain }} />

      {/* Vignette and reading scrim */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(140% 115% at 65% 48%, transparent 55%, rgb(5 10 20 / 0.7) 100%)" }}
      />
      <div
        className="absolute inset-y-0 left-0 w-full md:w-[58%]"
        style={{ background: "linear-gradient(90deg, rgb(8 15 29 / 0.65) 0%, rgb(8 15 29 / 0.3) 60%, transparent 100%)" }}
      />
      {!isHome && <div className="absolute inset-0 bg-midnight/35" />}
    </div>
  );
}
