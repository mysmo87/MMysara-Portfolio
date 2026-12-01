/**
 * Runs the confidentiality regression suite against the configured knowledge
 * base and exits non-zero on any failure (suitable for CI).
 * Run: npm run kb:regression
 */
const { runRegression } = await import("../src/server/kb/rag/regression");
const { closeDatabases } = await import("../src/server/kb/db");
const { results } = await runRegression({ id: "cli", email: "cli@localhost", role: "admin" }, { useLlm: process.env.KB_REGRESSION_USE_LLM !== "false" });
for (const r of results) console.log(`${r.status.toUpperCase().padEnd(7)} ${r.name}: ${r.detail}`);
await closeDatabases();
process.exit(results.some((r) => r.status === "fail") ? 1 : 0);
