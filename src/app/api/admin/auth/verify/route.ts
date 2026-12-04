import { audit } from "@/server/kb/audit";
import { adminJson, clearLoginFailures, loginAllowed, recordLoginFailure, sameOriginMutation } from "@/server/kb/auth/guard";
import { clearChallengeCookie, completeSecondStep } from "@/server/kb/auth/mfa";
import { clientAddress, createSession, readCookie } from "@/server/kb/auth/session";
import { CHALLENGE_COOKIE, verifyChallengeToken } from "@/server/kb/auth/token";
import { recordLoginSuccess } from "@/server/kb/auth/users";
import { kbConfigProblems } from "@/server/kb/config";
import { hashClient } from "@/server/kb/crypto";

/**
 * Second sign-in step: an authenticator code, a recovery code, or the first
 * code from a newly enrolled authenticator. Creates the session on success.
 */
export async function POST(request: Request) {
  if (kbConfigProblems().length) return adminJson(503, { error: "The knowledge base is not configured." });
  if (!sameOriginMutation(request)) return adminJson(403, { error: "Request rejected." });

  const challenge = verifyChallengeToken(readCookie(request, CHALLENGE_COOKIE));
  const expired = () =>
    Response.json(
      { error: "This sign-in has expired. Enter your email and password again.", restart: true },
      { status: 401, headers: { "Set-Cookie": clearChallengeCookie(), "Cache-Control": "no-store" } },
    );
  if (!challenge) return expired();

  let body: { code?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return adminJson(400, { error: "Invalid request." });
  }
  const clientHash = hashClient(clientAddress(request));
  const throttleKey = `${clientHash}:second-step`;
  if (!loginAllowed(throttleKey)) return adminJson(429, { error: "Too many attempts. Try again later." });

  const result = await completeSecondStep(challenge.challengeId, String(body.code ?? ""));
  if (!result.ok) {
    recordLoginFailure(throttleKey);
    await audit(
      null,
      "auth.second_step_failed",
      { type: "user", id: result.userId ?? null },
      { reason: result.reason },
      clientHash,
    );
    if (result.reason === "invalid") return adminJson(401, { error: "That code is not valid. Check your authenticator app and try again." });
    return expired();
  }

  clearLoginFailures(throttleKey);
  const { user } = result;
  await recordLoginSuccess(user.id);
  const session = await createSession(user, request, { mfa: true });
  const actor = { id: user.id, email: user.email, role: user.role };
  if (result.method === "enrollment") await audit(actor, "auth.authenticator_enrolled", { type: "user", id: user.id }, {}, clientHash);
  await audit(actor, "auth.login", { type: "user", id: user.id }, { method: result.method }, clientHash);

  const headers = new Headers({ "Cache-Control": "no-store" });
  headers.append("Set-Cookie", session);
  headers.append("Set-Cookie", clearChallengeCookie());
  return Response.json(
    { step: "done", recoveryCodes: result.recoveryCodes, recoveryCodesRemaining: result.recoveryCodesRemaining },
    { headers },
  );
}
