import { connection } from "next/server";
import { dashboard } from "@/server/kb/dashboard";
import { withAdmin } from "@/server/kb/http";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "dashboard:read", async () => dashboard());
}
