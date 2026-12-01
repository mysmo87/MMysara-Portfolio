import { audit } from "@/server/kb/audit";
import { adminJson, clearLoginFailures, loginAllowed, recordLoginFailure } from "@/server/kb/auth/guard";
import { clientAddress, createSession } from "@/server/kb/auth/session";
import { authenticate } from "@/server/kb/auth/users";
import { kbConfigProblems } from "@/server/kb/config";
import { hashClient } from "@/server/kb/crypto";

export async function POST(request: Request) {
  if (kbConfigProblems().length) return adminJson(503, { error: "The knowledge base is not configured." });
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let sameOrigin = false;
  try {
    sameOrigin = Boolean(origin) && new URL(origin!).host === host;
  } catch {
    sameOrigin = false;
  }
  if (request.headers.get("x-kb-admin") !== "1" || !sameOrigin) return adminJson(403, { error: "Request rejected." });

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return adminJson(400, { error: "Invalid request." });
  }
  const email = String(body.email ?? "").slice(0, 200).toLowerCase();
  const password = String(body.password ?? "").slice(0, 500);
  const throttleKey = `${hashClient(clientAddress(request))}:${email}`;
  if (!loginAllowed(throttleKey)) return adminJson(429, { error: "Too many attempts. Try again later." });

  const user = email && password ? await authenticate(email, password) : null;
  if (!user) {
    recordLoginFailure(throttleKey);
    await audit(null, "auth.login_failed", { type: "user" }, {}, hashClient(clientAddress(request)));
    return adminJson(401, { error: "Invalid email or password." });
  }
  clearLoginFailures(throttleKey);
  const cookie = await createSession(user, request);
  await audit({ id: user.id, email: user.email, role: user.role }, "auth.login", { type: "user", id: user.id }, {}, hashClient(clientAddress(request)));
  return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" } });
}
