import { afterEach, describe, expect, it, vi } from "vitest";
import { setupKb } from "./kb-helpers";

const ORIGIN = "http://portal.test";

function post(path: string, body: unknown, cookie?: string): Request {
  const headers = new Headers({ "content-type": "application/json", origin: ORIGIN, host: "portal.test", "x-kb-admin": "1", "x-forwarded-for": "198.51.100.20" });
  if (cookie) headers.set("cookie", cookie);
  return new Request(`${ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(body) });
}

/** Collects name=value pairs from Set-Cookie headers (ignores cleared cookies). */
function cookiesFrom(res: Response): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const [name, ...rest] = pair.split("=");
    const value = rest.join("=");
    if (value) out[name.trim()] = value;
  }
  return out;
}

async function routes() {
  const login = (await import("@/app/api/admin/auth/login/route")).POST;
  const verify = (await import("@/app/api/admin/auth/verify/route")).POST;
  return {
    login: (email: string, password: string) => login(post("/api/admin/auth/login", { email, password })),
    verify: (code: string, challenge: string) => verify(post("/api/admin/auth/verify", { code }, `kb_signin=${challenge}`)),
  };
}

afterEach(() => {
  vi.useRealTimers();
  delete process.env.ADMIN_MFA_REQUIRED;
});

describe("TOTP (RFC 6238)", () => {
  it("matches the RFC 6238 SHA-1 reference values", async () => {
    const { base32Encode, totpCode, timeStep } = await import("@/server/kb/auth/totp");
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(secret).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    const at = (seconds: number) => totpCode(secret, timeStep(seconds * 1000));
    // The RFC lists 8-digit values; authenticator apps use the last 6 digits.
    expect(at(59)).toBe("287082");
    expect(at(1111111109)).toBe("081804");
    expect(at(1111111111)).toBe("050471");
    expect(at(1234567890)).toBe("005924");
    expect(at(2000000000)).toBe("279037");
    expect(at(20000000000)).toBe("353130");
  });

  it("accepts one step of clock drift, refuses replays and malformed codes", async () => {
    const { generateTotpSecret, totpCode, timeStep, verifyTotp, base32Decode, base32Encode } = await import("@/server/kb/auth/totp");
    const secret = generateTotpSecret();
    expect(base32Encode(base32Decode(secret))).toBe(secret);
    const now = Date.UTC(2026, 0, 1, 12, 0, 10);
    const step = timeStep(now);
    expect(verifyTotp(secret, totpCode(secret, step), { now })).toBe(step);
    expect(verifyTotp(secret, totpCode(secret, step - 1), { now })).toBe(step - 1);
    expect(verifyTotp(secret, totpCode(secret, step + 1), { now })).toBe(step + 1);
    expect(verifyTotp(secret, totpCode(secret, step - 3), { now })).toBeNull();
    expect(verifyTotp(secret, totpCode(secret, step), { now, lastUsedStep: step })).toBeNull();
    expect(verifyTotp(secret, "12345", { now })).toBeNull();
    expect(verifyTotp(secret, "abcdef", { now })).toBeNull();
  });

  it("generates distinct recovery codes and normalizes typed input", async () => {
    const { generateRecoveryCodes, normalizeRecoveryCode } = await import("@/server/kb/auth/totp");
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) expect(c).toMatch(/^[a-z2-7]{5}-[a-z2-7]{5}$/);
    expect(normalizeRecoveryCode(codes[0].toUpperCase().replace("-", " "))).toBe(codes[0]);
    expect(normalizeRecoveryCode("123456")).toBeNull();
  });
});

describe("two-step sign-in", () => {
  it("enrolls on first sign-in, then requires a fresh authenticator code", async () => {
    await setupKb();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 5, 1, 9, 0, 5));
    const { createUser } = await import("@/server/kb/auth/users");
    const { totpCode, timeStep } = await import("@/server/kb/auth/totp");
    const { currentAdmin } = await import("@/server/kb/auth/session");
    const r = await routes();
    await createUser({ email: "owner@example.local", name: "Owner", role: "admin", password: "a-long-test-password-1" });

    expect((await r.login("owner@example.local", "wrong-password-entirely")).status).toBe(401);

    // Password alone never yields a session: enrollment is required.
    const first = await r.login("owner@example.local", "a-long-test-password-1");
    const firstBody = (await first.json()) as { step: string; enrollment: { secret: string; uri: string; qr: string } };
    expect(firstBody.step).toBe("enroll");
    expect(firstBody.enrollment.uri).toMatch(/^otpauth:\/\/totp\/.+secret=[A-Z2-7]+/);
    expect(firstBody.enrollment.qr.startsWith("data:image/svg+xml;base64,")).toBe(true);
    const firstCookies = cookiesFrom(first);
    expect(firstCookies.kb_session).toBeUndefined();
    const challenge = firstCookies.kb_signin;
    expect(challenge).toBeTruthy();
    expect(first.headers.getSetCookie()[0]).toContain("Path=/api/admin/auth");

    const secret = firstBody.enrollment.secret;
    const step = timeStep();
    expect((await r.verify(totpCode(secret, step + 5), challenge)).status).toBe(401);
    const enrolled = await r.verify(totpCode(secret, step), challenge);
    expect(enrolled.status).toBe(200);
    const enrolledBody = (await enrolled.json()) as { recoveryCodes: string[] };
    expect(enrolledBody.recoveryCodes).toHaveLength(10);
    const session = cookiesFrom(enrolled).kb_session;
    expect(session).toBeTruthy();
    const ctx = await currentAdmin(new Request(ORIGIN, { headers: { cookie: `kb_session=${session}` } }));
    expect(ctx?.user.email).toBe("owner@example.local");

    // The challenge cannot be reused after success.
    expect((await r.verify(totpCode(secret, step + 1), challenge)).status).toBe(401);

    // Next sign-in: the same code (same time step) is refused as a replay.
    const second = await r.login("owner@example.local", "a-long-test-password-1");
    expect(((await second.json()) as { step: string }).step).toBe("verify");
    const challenge2 = cookiesFrom(second).kb_signin;
    const replay = await r.verify(totpCode(secret, step), challenge2);
    expect(replay.status).toBe(401);
    expect(((await replay.json()) as { restart?: boolean }).restart).toBeUndefined();

    // Thirty seconds later a new code works.
    vi.setSystemTime(Date.now() + 30_000);
    const ok = await r.verify(totpCode(secret, timeStep()), challenge2);
    expect(ok.status).toBe(200);
    expect(cookiesFrom(ok).kb_session).toBeTruthy();

    // Recovery codes work once each.
    const recoveryCode = enrolledBody.recoveryCodes[0];
    const third = await r.login("owner@example.local", "a-long-test-password-1");
    const challenge3 = cookiesFrom(third).kb_signin;
    const recovered = await r.verify(recoveryCode.toUpperCase(), challenge3);
    expect(recovered.status).toBe(200);
    expect(((await recovered.json()) as { recoveryCodesRemaining: number }).recoveryCodesRemaining).toBe(9);
    const fourth = await r.login("owner@example.local", "a-long-test-password-1");
    expect((await r.verify(recoveryCode, cookiesFrom(fourth).kb_signin)).status).toBe(401);
  }, 60_000);

  it("limits guesses per challenge and locks the account after repeated failures", async () => {
    await setupKb();
    const { createUser, authenticate } = await import("@/server/kb/auth/users");
    const { mfaState } = await import("@/server/kb/auth/mfa");
    const r = await routes();
    const user = await createUser({ email: "reviewer@example.local", name: "Reviewer", role: "reviewer", password: "a-long-test-password-2" });

    const start = await r.login("reviewer@example.local", "a-long-test-password-2");
    const challenge = cookiesFrom(start).kb_signin;
    const statuses: Array<{ status: number; restart?: boolean }> = [];
    for (let i = 0; i < 6; i++) {
      const res = await r.verify("000000", challenge);
      statuses.push({ status: res.status, restart: ((await res.json()) as { restart?: boolean }).restart });
    }
    expect(statuses.slice(0, 4).every((s) => s.status === 401 && !s.restart)).toBe(true);
    expect(statuses[4].restart).toBe(true);
    // The sixth guess is stopped by the per-address throttle, or by the spent challenge.
    expect(statuses[5].status === 429 || statuses[5].restart === true).toBe(true);
    expect((await mfaState(user.id)).enabled).toBe(false);

    // Five failed codes plus three failed passwords reach the lockout threshold,
    // and a correct password does not clear the counter on its own.
    await r.login("reviewer@example.local", "a-long-test-password-2");
    for (let i = 0; i < 3; i++) await authenticate("reviewer@example.local", "wrong-password-attempt");
    expect(await authenticate("reviewer@example.local", "a-long-test-password-2")).toBeNull();
  }, 60_000);

  it("refuses sessions created without the second step while it is required", async () => {
    await setupKb();
    const { createUser } = await import("@/server/kb/auth/users");
    const { createSession, currentAdmin } = await import("@/server/kb/auth/session");
    const user = await createUser({ email: "legacy@example.local", name: "Legacy", role: "viewer", password: "a-long-test-password-3" });
    const cookie = (await createSession(user, new Request(ORIGIN), { mfa: false })).split(";")[0];
    const request = new Request(ORIGIN, { headers: { cookie } });
    expect(await currentAdmin(request)).toBeNull();
    process.env.ADMIN_MFA_REQUIRED = "false";
    expect((await currentAdmin(request))?.user.id).toBe(user.id);
    delete process.env.ADMIN_MFA_REQUIRED;

    const mfaCookie = (await createSession(user, new Request(ORIGIN), { mfa: true })).split(";")[0];
    expect((await currentAdmin(new Request(ORIGIN, { headers: { cookie: mfaCookie } })))?.user.id).toBe(user.id);
  });

  it("regenerates recovery codes with a current code and resets a lost authenticator", async () => {
    await setupKb();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 5, 2, 9, 0, 5));
    const { createUser } = await import("@/server/kb/auth/users");
    const { totpCode, timeStep } = await import("@/server/kb/auth/totp");
    const { regenerateRecoveryCodes, resetMfa, mfaState } = await import("@/server/kb/auth/mfa");
    const { currentAdmin } = await import("@/server/kb/auth/session");
    const r = await routes();
    const user = await createUser({ email: "admin2@example.local", name: "Admin", role: "admin", password: "a-long-test-password-4" });
    const start = await r.login("admin2@example.local", "a-long-test-password-4");
    const { enrollment } = (await start.json()) as { enrollment: { secret: string } };
    const done = await r.verify(totpCode(enrollment.secret, timeStep()), cookiesFrom(start).kb_signin);
    const { recoveryCodes } = (await done.json()) as { recoveryCodes: string[] };
    const session = cookiesFrom(done).kb_session;

    expect(await regenerateRecoveryCodes(user.id, "000000")).toBeNull();
    vi.setSystemTime(Date.now() + 30_000);
    const fresh = await regenerateRecoveryCodes(user.id, totpCode(enrollment.secret, timeStep()));
    expect(fresh).toHaveLength(10);
    expect(fresh).not.toContain(recoveryCodes[0]);

    expect(await resetMfa("ADMIN2@example.local")).toMatchObject({ id: user.id });
    expect(await mfaState(user.id)).toMatchObject({ enabled: false, recoveryCodesRemaining: 0 });
    expect(await currentAdmin(new Request(ORIGIN, { headers: { cookie: `kb_session=${session}` } }))).toBeNull();
    const again = await r.login("admin2@example.local", "a-long-test-password-4");
    expect(((await again.json()) as { step: string }).step).toBe("enroll");
    expect(await resetMfa("nobody@example.local")).toBeNull();
  }, 60_000);

  it("stores the authenticator secret encrypted and recovery codes only as keyed hashes", async () => {
    await setupKb();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 5, 3, 9, 0, 5));
    const { createUser } = await import("@/server/kb/auth/users");
    const { totpCode, timeStep } = await import("@/server/kb/auth/totp");
    const { privateDb } = await import("@/server/kb/db");
    const r = await routes();
    await createUser({ email: "store@example.local", name: "Store", role: "admin", password: "a-long-test-password-5" });
    const start = await r.login("store@example.local", "a-long-test-password-5");
    const { enrollment } = (await start.json()) as { enrollment: { secret: string } };
    const done = await r.verify(totpCode(enrollment.secret, timeStep()), cookiesFrom(start).kb_signin);
    const { recoveryCodes } = (await done.json()) as { recoveryCodes: string[] };
    const db = await privateDb();
    const [row] = await db.query<{ totp_secret: string }>("SELECT totp_secret FROM admin_users WHERE email = 'store@example.local'");
    expect(row.totp_secret.startsWith("v1:")).toBe(true);
    expect(row.totp_secret).not.toContain(enrollment.secret);
    const hashes = await db.query<{ code_hash: string }>("SELECT code_hash FROM admin_recovery_codes");
    const dump = JSON.stringify(hashes);
    for (const c of recoveryCodes) expect(dump).not.toContain(c);
  }, 60_000);
});
