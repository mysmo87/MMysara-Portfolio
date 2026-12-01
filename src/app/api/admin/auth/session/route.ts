import { connection } from "next/server";
import { permissionsFor } from "@/server/kb/auth/rbac";
import { withAdmin } from "@/server/kb/http";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "dashboard:read", async ({ user }) => ({ user, permissions: permissionsFor(user.role) }));
}
