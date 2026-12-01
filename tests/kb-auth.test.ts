import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { setupKb } from "./kb-helpers";

describe("administrator authentication", () => {
  it("hashes passwords with scrypt and verifies them", async () => {
    const { hashPassword, verifyPassword } = await import("@/server/kb/auth/password");
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong password entirely", hash)).toBe(false);
    await expect(hashPassword("short")).rejects.toThrow();
  }, 30_000);

  it("signs session tokens and rejects tampering or expiry", async () => {
    await setupKb();
    const { createToken, verifyToken } = await import("@/server/kb/auth/token");
    const id = crypto.randomUUID();
    const token = createToken(id, new Date(Date.now() + 60_000));
    expect(verifyToken(token)?.sessionId).toBe(id);
    expect(verifyToken(token.slice(0, -2) + "xx")).toBeNull();
    expect(verifyToken(createToken(id, new Date(Date.now() - 1000)))).toBeNull();
    expect(verifyToken(`${crypto.randomUUID()}.${token.split(".")[1]}.${token.split(".")[2]}`)).toBeNull();
  });

  it("enforces role permissions", async () => {
    const { can } = await import("@/server/kb/auth/rbac");
    expect(can("admin", "documents:publish")).toBe(true);
    expect(can("reviewer", "documents:publish")).toBe(false);
    expect(can("reviewer", "documents:approve")).toBe(true);
    expect(can("viewer", "documents:original")).toBe(false);
    expect(can("viewer", "documents:upload")).toBe(false);
  });

  it("locks accounts after repeated failures and authenticates valid users", async () => {
    await setupKb();
    const { createUser, authenticate } = await import("@/server/kb/auth/users");
    await createUser({ email: "Reviewer@Example.local", name: "Reviewer", role: "reviewer", password: "a-long-test-password-1" });
    expect((await authenticate("reviewer@example.local", "a-long-test-password-1"))?.role).toBe("reviewer");
    for (let i = 0; i < 8; i++) await authenticate("reviewer@example.local", "wrong-password-attempt");
    expect(await authenticate("reviewer@example.local", "a-long-test-password-1")).toBeNull();
  }, 60_000);

  it("creates the first administrator from bootstrap variables only once", async () => {
    await setupKb();
    const { bootstrapAdmin } = await import("@/server/kb/startup");
    const { authenticate } = await import("@/server/kb/auth/users");
    expect(await bootstrapAdmin({})).toBe("skipped");
    expect(await bootstrapAdmin({ ADMIN_BOOTSTRAP_EMAIL: "owner@example.local", ADMIN_BOOTSTRAP_PASSWORD: "short" })).toBe("incomplete");
    expect(await bootstrapAdmin({ ADMIN_BOOTSTRAP_EMAIL: "Owner@Example.local", ADMIN_BOOTSTRAP_PASSWORD: "a-long-bootstrap-password" })).toBe("created");
    expect((await authenticate("owner@example.local", "a-long-bootstrap-password"))?.role).toBe("admin");
    expect(await bootstrapAdmin({ ADMIN_BOOTSTRAP_EMAIL: "other@example.local", ADMIN_BOOTSTRAP_PASSWORD: "another-long-password" })).toBe("exists");
    expect(await authenticate("other@example.local", "another-long-password")).toBeNull();
  }, 60_000);
});

describe("separation of public and private environments", () => {
  it("the public advisor route never imports the private store or originals", () => {
    const root = process.cwd();
    const seen = new Set<string>();
    const forbidden = ["server/kb/documents", "server/kb/storage", "server/kb/dictionary-store", "server/kb/auth"];
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/from\s+"(@\/[^"]+|\.{1,2}\/[^"]+)"/g)) {
        const spec = m[1];
        const base = spec.startsWith("@/") ? path.join(root, "src", spec.slice(2)) : path.resolve(path.dirname(file), spec);
        const resolved = [".ts", ".tsx", "/index.ts"].map((ext) => base + ext).find((p) => { try { readFileSync(p); return true; } catch { return false; } });
        if (!resolved) continue;
        for (const f of forbidden) expect(resolved.includes(f), `${file} imports ${resolved}`).toBe(false);
        visit(resolved);
      }
    };
    visit(path.join(root, "src", "app", "api", "advisor", "route.ts"));
    expect(seen.size).toBeGreaterThan(5);
  });
});

describe("upload size limits", () => {
  it("stops reading a request body as soon as it passes the limit", async () => {
    const { readLimitedBody } = await import("@/server/kb/http");
    const small = new Request("http://localhost/x", { method: "POST", body: new Uint8Array(1000) });
    expect((await readLimitedBody(small, 2000)).length).toBe(1000);
    const declared = new Request("http://localhost/x", { method: "POST", body: new Uint8Array(10), headers: { "content-length": "999999999" } });
    await expect(readLimitedBody(declared, 2000)).rejects.toMatchObject({ status: 413 });
    let pulled = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled++;
        controller.enqueue(new Uint8Array(1024));
      },
    });
    const streamed = new Request("http://localhost/x", { method: "POST", body: endless, duplex: "half" } as RequestInit);
    await expect(readLimitedBody(streamed, 10 * 1024)).rejects.toMatchObject({ status: 413 });
    expect(pulled).toBeLessThan(20);
  });
});
