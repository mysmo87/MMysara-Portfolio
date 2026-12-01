// Static export for GitHub Pages. Server-only parts (API routes, the private
// administration portal and its proxy) are set aside for the duration of the
// build and restored afterwards, so they are never part of the public site.
// Usage: NEXT_PUBLIC_BASE_PATH=/repo-name npm run build:static
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync } from "node:fs";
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
