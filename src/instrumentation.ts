/**
 * Server start-up hook (Next.js instrumentation). Prepares the knowledge base
 * in server mode. Not part of the static GitHub Pages build.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startKnowledgeBase } = await import("./server/kb/startup");
  // Not awaited: a slow or unavailable database must not stop the public site
  // from starting. /api/health reports the knowledge base state.
  void startKnowledgeBase().catch((err: unknown) => {
    console.error(`[kb] Start-up failed: ${String(err).slice(0, 300)}`);
  });
}
