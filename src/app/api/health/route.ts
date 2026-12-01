import { connection } from "next/server";
import { kbConfigProblems, kbPartiallyConfigured } from "@/server/kb/config";

type Check = "ok" | "error" | "misconfigured" | "not_configured";

const withTimeout = <T,>(promise: Promise<T>, ms: number) =>
  Promise.race([promise, new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);

/**
 * Health check for the hosting platform. Reports only coarse states, never
 * configuration details or errors.
 */
export async function GET() {
  await connection();
  let knowledgeBase: Check = "not_configured";
  if (kbConfigProblems().length > 0) {
    // Settings present but incomplete: fail the check so a broken deploy is not promoted.
    if (kbPartiallyConfigured()) knowledgeBase = "misconfigured";
  } else {
    try {
      const { indexDb, privateDb } = await import("@/server/kb/db");
      await withTimeout(
        Promise.all([privateDb().then((db) => db.query("SELECT 1")), indexDb().then((db) => db.query("SELECT 1"))]),
        8000,
      );
      knowledgeBase = "ok";
    } catch {
      knowledgeBase = "error";
    }
  }
  const healthy = knowledgeBase === "ok" || knowledgeBase === "not_configured";
  return Response.json(
    {
      status: healthy ? "ok" : "degraded",
      checks: { app: "ok", knowledgeBase },
      // Deployed commit (set by the hosting platform; the repository is public).
      build: (process.env.RENDER_GIT_COMMIT ?? process.env.SOURCE_COMMIT ?? "").slice(0, 7) || null,
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
