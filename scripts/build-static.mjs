// Static export for GitHub Pages. Server-only parts (API routes, the private
// administration portal and its proxy) are set aside for the duration of the
// build and restored afterwards, so they are never part of the public site.
// Usage: NEXT_PUBLIC_BASE_PATH=/repo-name npm run build:static
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

const parkDir = ".api-routes-parked";
const serverOnly = ["src/app/api", "src/app/admin", "src/proxy.ts", "src/instrumentation.ts"];
if (existsSync(parkDir)) throw new Error(`${parkDir} exists; restore its contents first.`);
mkdirSync(parkDir);

const parked = [];
for (const p of serverOnly) {
  if (!existsSync(p)) continue;
  const target = path.join(parkDir, p.replace(/[/\\]/g, "__"));
  renameSync(p, target);
  parked.push([p, target]);
}
try {
  execSync("npx next build", {
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_STATIC_EXPORT: "true" },
  });
} finally {
  for (const [original, target] of parked) renameSync(target, original);
  execSync(`rm -rf ${parkDir}`);
}

// Pages whose feature switch is off (src/content/features.ts) render "not found".
// Leave them out of the export as well, so GitHub Pages answers with a real 404.
const featureRoutes = {
  executionStrategy: "execution-strategy",
  strategyBuilder: "build-your-strategy",
  aiAdvisor: "advisor",
};
const featureSource = readFileSync("src/content/features.ts", "utf8");
for (const [feature, route] of Object.entries(featureRoutes)) {
  const match = featureSource.match(new RegExp(`\\b${feature}:\\s*(true|false)\\b`));
  if (!match) throw new Error(`Feature switch "${feature}" not found in src/content/features.ts`);
  if (match[1] === "false") rmSync(path.join("out", route), { recursive: true, force: true });
}
