import { audit } from "@/server/kb/audit";
import { requireAdmin } from "@/server/kb/auth/guard";
import { clearSessionCookie, revokeSession } from "@/server/kb/auth/session";

export async function POST(request: Request) {
  const ctx = await requireAdmin(request, "dashboard:read");
  if (!(ctx instanceof Response)) {
    await revokeSession(ctx.sessionId);
    await audit({ id: ctx.user.id, email: ctx.user.email, role: ctx.user.role }, "auth.logout", { type: "user", id: ctx.user.id });
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie(), "Cache-Control": "no-store" } });
}
