import { audit } from "@/server/kb/audit";
import { adminJson, clearLoginFailures, loginAllowed, recordLoginFailure, sameOriginMutation } from "@/server/kb/auth/guard";
import { beginSecondStep } from "@/server/kb/auth/mfa";
import { clientAddress, createSession } from "@/server/kb/auth/session";
import { authenticate, recordLoginSuccess } from "@/server/kb/auth/users";
import { kbConfigProblems } from "@/server/kb/config";
import { hashClient } from "@/server/kb/crypto";

/**
 * First sign-in step: email and password. When two-step sign-in applies, no
 * session is created here; the response asks for an authenticator code (or
 * for enrollment) and sets a short-lived challenge cookie instead.
 */
export async function POST(request: Request) {
  if (kbConfigProblems().length) return adminJson(503, { error: "The knowledge base is not configured." });
  if (!sameOriginMutation(request)) return adminJson(403, { error: "Request rejected." });

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return adminJson(400, { error: "Invalid request." });
  }
  const email = String(body.email ?? "").slice(0, 200).toLowerCase();
  const password = String(body.password ?? "").slice(0, 500);
  const clientHash = hashClient(clientAddress(request));
  const throttleKey = `${clientHash}:${email}`;
  if (!loginAllowed(throttleKey)) return adminJson(429, { error: "Too many attempts. Try again later." });

  const user = email && password ? await authenticate(email, password) : null;
  if (!user) {
    recordLoginFailure(throttleKey);
    await audit(null, "auth.login_failed", { type: "user" }, {}, clientHash);
    return adminJson(401, { error: "Invalid email or password." });
  }
  clearLoginFailures(throttleKey);
  const actor = { id: user.id, email: user.email, role: user.role };

  const next = await beginSecondStep(user, clientHash);
  if (next.step === "verify") {
    await audit(actor, "auth.password_ok", { type: "user", id: user.id }, { next: "authenticator" }, clientHash);
    return Response.json({ step: "verify" }, { headers: { "Set-Cookie": next.cookie, "Cache-Control": "no-store" } });
  }
  if (next.step === "enroll") {
    await audit(actor, "auth.password_ok", { type: "user", id: user.id }, { next: "enrollment" }, clientHash);
    return Response.json(
      { step: "enroll", enrollment: next.enrollment },
      { headers: { "Set-Cookie": next.cookie, "Cache-Control": "no-store" } },
    );
  }

  // Two-step sign-in not required and not set up (local development only).
  await recordLoginSuccess(user.id);
  const cookie = await createSession(user, request, { mfa: false });
  await audit(actor, "auth.login", { type: "user", id: user.id }, { method: "password" }, clientHash);
  return Response.json({ step: "done" }, { headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" } });
}
