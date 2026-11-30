// Static export for GitHub Pages. API routes need a server, so they are set
// aside for the duration of the build and restored afterwards.
// Usage: NEXT_PUBLIC_BASE_PATH=/repo-name npm run build:static
import { execSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const api = "src/app/api";
const parked = ".api-routes-parked";
if (existsSync(parked)) throw new Error(`${parked} exists; restore it to ${api} first.`);

renameSync(api, parked);
try {
  execSync("npx next build", {
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_STATIC_EXPORT: "true" },
  });
} finally {
  renameSync(parked, api);
}
