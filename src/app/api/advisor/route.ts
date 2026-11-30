import { connection, type NextRequest } from "next/server";
import { solutionBySlug } from "@/content/solutions";
import { advisorConfig, isConfigured } from "@/server/advisor/config";
import { knowledgeBase, renderKnowledge } from "@/server/advisor/knowledge";
import { contextInstructions, systemInstructions } from "@/server/advisor/prompt";
import { askClaude } from "@/server/advisor/provider";
import { checkRateLimit } from "@/server/advisor/rate-limit";
import {
  advisorRequestSchema,
  MAX_BODY_BYTES,
  MAX_HISTORY,
  MAX_MESSAGE_CHARS,
} from "@/server/advisor/validate";
import type { AdvisorErrorCode, AdvisorStatus } from "@/lib/advisor-types";

const noStore = { "Cache-Control": "no-store" };

const fail = (status: number, code: AdvisorErrorCode, message: string, headers: Record<string, string> = {}) =>
  Response.json({ code, error: message }, { status, headers: { ...noStore, ...headers } });

function status(): AdvisorStatus {
  const config = advisorConfig();
  const kb = knowledgeBase(config.includeDraft);
  const configured = isConfigured(config);
  const reason = !configured
    ? "provider_not_configured"
    : kb.substantiveCount === 0
      ? "no_approved_knowledge"
      : null;
  return {
    mode: reason ? "prototype" : "live",
    reason,
    knowledge: {
      approved: kb.approvedCount,
      total: kb.totalCount,
      draftIncluded: config.includeDraft,
    },
    limits: { maxMessageChars: MAX_MESSAGE_CHARS, maxHistory: MAX_HISTORY },
  };
}

/** Reports whether the advisor is live or in its prototype state. */
export async function GET() {
  await connection();
  return Response.json(status(), { headers: noStore });
}

function clientKey(request: NextRequest): string {
  // Behind a trusted proxy, the first X-Forwarded-For entry is the visitor.
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "anonymous";
}

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser clients; still rate limited.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail(403, "forbidden", "Cross-origin requests are not accepted.");
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return fail(415, "invalid_request", "Expected a JSON request.");
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, "invalid_request", "The request is too large.");

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, "invalid_request", "The request could not be read.");
  }

  const parsed = advisorRequestSchema.safeParse(json);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "The request is not valid.";
    return fail(400, "invalid_request", message);
  }

  const current = status();
  if (current.mode !== "live") {
    return fail(
      503,
      "not_configured",
      current.reason === "no_approved_knowledge"
        ? "The AI Advisor has no approved knowledge yet."
        : "The AI Advisor is not connected yet.",
    );
  }

  const config = advisorConfig();
  const limit = checkRateLimit(clientKey(request), config.rateLimitMax, config.rateLimitWindowMs, config.dailyCap);
  if (!limit.allowed) {
    return fail(
      429,
      "rate_limited",
      limit.reason === "daily"
        ? "The AI Advisor has reached its daily limit. Please try again tomorrow."
        : "You have reached the conversation limit for now. Please try again shortly.",
      { "Retry-After": String(limit.retryAfterSeconds) },
    );
  }

  const kb = knowledgeBase(config.includeDraft);
  const solution = parsed.data.solution ? solutionBySlug(parsed.data.solution) : undefined;
  const result = await askClaude({
    config,
    system: systemInstructions(renderKnowledge(kb.documents)),
    context: contextInstructions(solution ? { name: solution.name, slug: solution.slug } : undefined),
    messages: parsed.data.messages,
  });

  if (result.kind === "answer") {
    return Response.json({ reply: result.text }, { headers: noStore });
  }
  if (result.kind === "declined") {
    return Response.json(
      {
        reply:
          "I can't help with that request. I can answer questions about the advisory portfolio, technologies, methodology and vision.",
      },
      { headers: noStore },
    );
  }
  return fail(
    result.retryable ? 503 : 500,
    "unavailable",
    "The AI Advisor is temporarily unavailable. Please try again later.",
  );
}
