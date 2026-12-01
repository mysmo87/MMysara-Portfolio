import { connection } from "next/server";
import { privateDb } from "@/server/kb/db";
import { withAdmin } from "@/server/kb/http";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "audit:read", async () => {
    const events = await (await privateDb()).query(
      "SELECT id, at, actor_email, role, action, target_type, target_id, details FROM audit_log ORDER BY at DESC LIMIT 300",
    );
    return { events };
  });
}
