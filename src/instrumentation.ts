/**
 * Server start-up hook (Next.js instrumentation). Prepares the knowledge base
 * in server mode. Not part of the static GitHub Pages build.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startKnowledgeBase } = await import("./server/kb/startup");
  // Not awaited: a slow or unavailable database must not stop the public site
  // from starting. Retries with back-off (for example while the database
  // restarts for maintenance); /api/health reports the state meanwhile.
  void (async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        await startKnowledgeBase();
        return;
      } catch (err) {
        const wait = Math.min(300, 5 * 2 ** Math.min(attempt, 6));
        console.error(`[kb] Start-up attempt ${attempt} failed, retrying in ${wait}s: ${String(err).slice(0, 200)}`);
        await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      }
    }
  })();
}
