// Generates the dot-matrix world map used by the Global Delivery Network page.
// Output: src/content/generated/world-dots.json
//
// Each dot is [x, y, isoNumericCountryCode]. Region membership is NOT baked in:
// regions are configured in src/content/delivery-network.ts by country code,
// so coverage can change without regenerating this file.
//
// Run: npm run generate:map

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topology = JSON.parse(
  readFileSync(require.resolve("world-atlas/countries-110m.json"), "utf8"),
);
const countries = feature(topology, topology.objects.countries).features;

const WIDTH = 1000;
const LAT_TOP = 75;
const LAT_BOTTOM = -56;
const HEIGHT = Math.round((WIDTH * (LAT_TOP - LAT_BOTTOM)) / 360);
const STEP = 2; // degrees between dots

const project = (lon, lat) => [
  Math.round(((lon + 180) / 360) * WIDTH * 10) / 10,
  Math.round(((LAT_TOP - lat) / (LAT_TOP - LAT_BOTTOM)) * HEIGHT * 10) / 10,
];

const dots = [];
for (let lat = LAT_TOP - STEP / 2; lat > LAT_BOTTOM; lat -= STEP) {
  for (let lon = -180 + STEP / 2; lon < 180; lon += STEP) {
    const match = countries.find((c) => geoContains(c, [lon, lat]));
    if (!match) continue;
    const [x, y] = project(lon, lat);
    dots.push([x, y, match.id ?? "000"]);
  }
}

const out = { width: WIDTH, height: HEIGHT, step: STEP, dots };
writeFileSync(
  new URL("../src/content/generated/world-dots.json", import.meta.url),
  JSON.stringify(out),
);
console.log(`Wrote ${dots.length} dots (${WIDTH}x${HEIGHT}).`);
