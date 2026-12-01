import { kbConfig } from "./config";
import { newId } from "./crypto";
import { privateDb } from "./db";

/**
 * Durable background job queue for ingestion and indexing, stored in the
 * private database. The web server runs a worker in-process (started at
 * server start-up); with the postgres provider, `npm run kb:worker` can run
 * the same loop as a separate process (set KB_INPROCESS_WORKER=false on the
 * web server). Jobs are claimed with SKIP LOCKED, so workers never collide.
 */

export type JobType = "process" | "index";
type Handler = (documentId: string) => Promise<void>;

const g = globalThis as typeof globalThis & {
  __kbJobHandlers?: Partial<Record<JobType, Handler>>;
  __kbWorker?: { timer: ReturnType<typeof setInterval> | null; running: boolean };
};
const handlers = (g.__kbJobHandlers ??= {});
const worker = (g.__kbWorker ??= { timer: null, running: false });

export function registerJobHandler(type: JobType, handler: Handler) {
  handlers[type] = handler;
}

export async function enqueue(type: JobType, documentId: string) {
  const db = await privateDb();
  await db.query("INSERT INTO jobs (id, type, document_id) VALUES ($1,$2,$3)", [newId(), type, documentId]);
  if (!kbConfig().inProcessWorker) return;
  ensureWorker();
  setTimeout(() => void runPendingJobs(), 0);
}

const STALE = "10 minutes";

/** Re-queues jobs whose worker stopped mid-way (restart or crash). */
async function recoverStaleJobs() {
  const db = await privateDb();
  await db.query(`UPDATE jobs SET status = 'queued' WHERE status = 'running' AND started_at < now() - interval '${STALE}'`);
}

/** Processes queued jobs one at a time until the queue is empty. */
export async function runPendingJobs(): Promise<number> {
  if (worker.running) return 0;
  worker.running = true;
  let processed = 0;
  try {
    const db = await privateDb();
    await recoverStaleJobs();
    for (;;) {
      const [job] = await db.query<{ id: string; type: JobType; document_id: string; attempts: number }>(
        `UPDATE jobs SET status = 'running', started_at = now(), attempts = attempts + 1
          WHERE id = (SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
            AND status = 'queued'
          RETURNING id, type, document_id, attempts`,
      );
      if (!job) break;
      try {
        const handler = handlers[job.type];
        if (!handler) throw new Error(`No handler for job type ${job.type}`);
        await handler(job.document_id);
        await db.query("UPDATE jobs SET status = 'done', finished_at = now(), error = NULL WHERE id = $1", [job.id]);
      } catch (err) {
        const message = (err as Error).message.slice(0, 500);
        const retry = job.attempts < 2;
        await db.query("UPDATE jobs SET status = $2, finished_at = now(), error = $3 WHERE id = $1", [job.id, retry ? "queued" : "failed", message]);
        if (!retry) console.error(`[kb] job ${job.type} failed: ${message}`);
      }
      processed++;
    }
  } finally {
    worker.running = false;
  }
  return processed;
}

/** Waits until no job is queued or running (tests, CLI and maintenance). */
export async function drainJobs(timeoutMs = 120_000): Promise<void> {
  const db = await privateDb();
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    await runPendingJobs();
    const [{ n }] = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM jobs WHERE status IN ('queued', 'running')");
    if (n === 0 && !worker.running) return;
    if (Date.now() > deadline) throw new Error("Timed out waiting for background jobs.");
    await new Promise((r) => setTimeout(r, 100));
  }
}

/** Starts the polling worker once per process (unless disabled by configuration). */
export function ensureWorker() {
  if (worker.timer || !kbConfig().inProcessWorker) return;
  worker.timer = setInterval(() => void runPendingJobs().catch(() => {}), 3000);
  worker.timer.unref?.();
}

export function stopWorker() {
  if (worker.timer) clearInterval(worker.timer);
  worker.timer = null;
}
