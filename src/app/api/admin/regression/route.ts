import { connection } from "next/server";
import { privateDb } from "@/server/kb/db";
import { readJson, withAdmin } from "@/server/kb/http";
import { runRegression } from "@/server/kb/rag/regression";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "regression:run", async () => {
    const runs = await (await privateDb()).query("SELECT id, at, actor_email, passed, failed, results FROM regression_runs ORDER BY at DESC LIMIT 10");
    return { runs };
  });
}

export async function POST(request: Request) {
  return withAdmin(request, "regression:run", async ({ user }) => {
    const body = await readJson<{ useLlm?: boolean }>(request).catch(() => ({ useLlm: true }));
    return runRegression({ id: user.id, email: user.email, role: user.role }, { useLlm: body.useLlm !== false });
  });
}
