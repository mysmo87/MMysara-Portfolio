/**
 * Standalone ingestion and indexing worker for the PostgreSQL provider.
 * (With the embedded PGlite provider the worker runs inside the web server.)
 * Run: npm run kb:worker
 */
import { kbConfig } from "../src/server/kb/config";
if (kbConfig().database.provider !== "postgres") {
  console.error("The standalone worker requires KB_DATABASE_PROVIDER=postgres. With PGlite, the web server runs the worker.");
  process.exit(1);
}
await import("../src/server/kb/documents");
const { runPendingJobs } = await import("../src/server/kb/jobs");
console.log("Knowledge base worker started.");
for (;;) {
  const n = await runPendingJobs().catch((err) => {
    console.error(err);
    return 0;
  });
  if (!n) await new Promise((r) => setTimeout(r, 3000));
}
