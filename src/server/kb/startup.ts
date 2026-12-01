import { audit } from "./audit";
import { countUsers, createUser } from "./auth/users";
import { kbConfig, kbConfigProblems, kbPartiallyConfigured } from "./config";
import { ensureWorker } from "./jobs";
// Registers the ingestion and indexing job handlers.
import "./documents";

/**
 * Creates the first administrator from ADMIN_BOOTSTRAP_EMAIL and
 * ADMIN_BOOTSTRAP_PASSWORD when no portal user exists yet. Intended for
 * hosted deployments without shell access; remove the password variable
 * after the first sign-in. Does nothing once any user exists.
 */
export async function bootstrapAdmin(env: Record<string, string | undefined> = process.env): Promise<"skipped" | "exists" | "incomplete" | "created"> {
  const email = env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase() ?? "";
  const password = env.ADMIN_BOOTSTRAP_PASSWORD ?? "";
  if (!email && !password) return "skipped";
  if ((await countUsers()) > 0) {
    if (password) console.warn("[kb] ADMIN_BOOTSTRAP_PASSWORD is still set although an administrator exists. Remove it.");
    return "exists";
  }
  if (!email || password.length < 12) {
    console.warn("[kb] Set ADMIN_BOOTSTRAP_EMAIL and an ADMIN_BOOTSTRAP_PASSWORD of at least 12 characters to create the first administrator.");
    return "incomplete";
  }
  const user = await createUser({ email, name: env.ADMIN_BOOTSTRAP_NAME?.trim() || email, role: "admin", password });
  await audit(null, "user.bootstrap", { type: "user", id: user.id }, { role: user.role });
  console.log("[kb] Created the first administrator. Remove ADMIN_BOOTSTRAP_PASSWORD from the environment now.");
  return "created";
}

/**
 * Runs once when the server starts: opens and migrates both databases,
 * creates the first administrator if requested, and starts the in-process
 * ingestion worker so queued jobs resume after a restart.
 */
export async function startKnowledgeBase(): Promise<void> {
  const problems = kbConfigProblems();
  if (problems.length) {
    if (kbPartiallyConfigured()) console.error(`[kb] Knowledge base configuration is incomplete: ${problems.join(" ")}`);
    else console.info("[kb] Knowledge base not configured; the advisor uses site content only.");
    return;
  }
  const { privateDb, indexDb } = await import("./db");
  await Promise.all([privateDb(), indexDb()]);
  await bootstrapAdmin();
  const { ensureFingerprintsCurrent } = await import("./documents");
  await ensureFingerprintsCurrent();
  if (kbConfig().inProcessWorker) ensureWorker();
  console.info("[kb] Knowledge base ready.");
}
