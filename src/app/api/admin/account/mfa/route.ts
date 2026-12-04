import { connection } from "next/server";
import { audit } from "@/server/kb/audit";
import { mfaRequired, mfaState, regenerateRecoveryCodes } from "@/server/kb/auth/mfa";
import { KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";

/** The signed-in user's own two-step sign-in status. */
export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "dashboard:read", async ({ user }) => ({ ...(await mfaState(user.id)), required: mfaRequired() }));
}

/** Replaces the signed-in user's recovery codes after a current authenticator code. */
export async function POST(request: Request) {
  return withAdmin(request, "dashboard:read", async ({ user, clientHash }) => {
    const body = await readJson<{ action?: string; code?: string }>(request, 2_000);
    if (body.action !== "regenerate-recovery-codes") throw new KbError("Unknown action.");
    const codes = await regenerateRecoveryCodes(user.id, String(body.code ?? "").slice(0, 20));
    const actor = { id: user.id, email: user.email, role: user.role };
    if (!codes) {
      await audit(actor, "auth.recovery_codes_denied", { type: "user", id: user.id }, {}, clientHash);
      throw new KbError("That code is not valid. Enter the current code from your authenticator app.", 400);
    }
    await audit(actor, "auth.recovery_codes_regenerated", { type: "user", id: user.id }, {}, clientHash);
    return { recoveryCodes: codes };
  });
}
