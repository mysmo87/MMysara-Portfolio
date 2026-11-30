import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/advisor/route";

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest("http://localhost:3000/api/advisor", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost:3000", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const valid = { messages: [{ role: "user", content: "Hello" }] };

describe("POST /api/advisor", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("never simulates answers when no provider is configured", async () => {
    vi.stubEnv("ADVISOR_PROVIDER", "none");
    const res = await POST(req(valid));
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("not_configured");
  });

  it("stays in prototype when a key exists but nothing is approved", async () => {
    vi.stubEnv("ADVISOR_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "test-placeholder");
    vi.stubEnv("ADVISOR_INCLUDE_DRAFT_KNOWLEDGE", "false");
    const res = await POST(req(valid));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/no approved knowledge/);
  });

  it("rejects cross-origin, malformed and invalid requests", async () => {
    expect((await POST(req(valid, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(req("{not json"))).status).toBe(400);
    expect((await POST(req({ messages: [] }))).status).toBe(400);
    expect((await POST(req(valid, { "content-type": "text/plain" }))).status).toBe(415);
  });
});
