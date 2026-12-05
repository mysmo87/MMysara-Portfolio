import { connection, type NextRequest } from "next/server";
import { domainById } from "@/content/domains";
import { solutionBySlug } from "@/content/solutions";
import { features } from "@/content/features";
import type { DomainId } from "@/content/types";
import { buildAdvisorActions } from "@/server/advisor/actions";
import { advisorConfig, isConfigured } from "@/server/advisor/config";
import { knowledgeBase, renderKnowledge } from "@/server/advisor/knowledge";
import { contextInstructions, systemInstructions } from "@/server/advisor/prompt";
import { askClaude } from "@/server/advisor/provider";
import { checkRateLimit } from "@/server/advisor/rate-limit";
import { clientAddress } from "@/server/client-ip";
import {
  advisorRequestSchema,
  MAX_BODY_BYTES,
  MAX_HISTORY,
  MAX_MESSAGE_CHARS,
} from "@/server/advisor/validate";
import type { AdvisorErrorCode, AdvisorStatus } from "@/lib/advisor-types";
import { kbConfigProblems } from "@/server/kb/config";
import { hashClient } from "@/server/kb/crypto";
import { answerQuestion } from "@/server/kb/rag/answer";
import { publishedChunkCount } from "@/server/kb/rag/index-store";

const noStore = { "Cache-Control": "no-store" };

const fail = (status: number, code: AdvisorErrorCode, message: string, headers: Record<string, string> = {}) =>
  Response.json({ code, error: message }, { status, headers: { ...noStore, ...headers } });

/**
 * Published chunks in the knowledge index (0 when the knowledge base is not
 * configured). The public advisor only ever reads the public index.
 */
async function publishedKnowledge(): Promise<number> {
  if (kbConfigProblems().length) return 0;
  try {
    return await publishedChunkCount();
  } catch (err) {
    console.warn(`[advisor] knowledge index unavailable: ${String(err).slice(0, 120)}`);
    return 0;
  }
}

async function status(): Promise<AdvisorStatus> {
  const config = advisorConfig();
  const kb = knowledgeBase(config.includeDraft);
  const indexed = await publishedKnowledge();
  const configured = isConfigured(config);
  const reason = !configured
    ? "provider_not_configured"
    : kb.substantiveCount === 0 && indexed === 0
      ? "no_approved_knowledge"
      : null;
  return {
    mode: reason ? "prototype" : "live",
    reason,
    knowledge: {
      approved: kb.approvedCount,
      total: kb.totalCount,
      draftIncluded: config.includeDraft,
      publishedChunks: indexed,
    },
    limits: { maxMessageChars: MAX_MESSAGE_CHARS, maxHistory: MAX_HISTORY },
  };
}

/**
 * While the AI Advisor switch is off (features.ts) the public endpoint answers
 * as if it did not exist. The administration playground has its own route and
 * is not affected.
 */
const hidden = () => Response.json({ error: "Not found." }, { status: 404, headers: noStore });

/** Reports whether the advisor is live or in its prototype state. */
export async function GET() {
  await connection();
  if (!features.aiAdvisor) return hidden();
  return Response.json(await status(), { headers: noStore });
}

/** Rate-limit key from headers the hosting edge controls, never the client (see client-ip.ts). */
const clientKey = (request: NextRequest): string => clientAddress(request.headers);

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
  if (!features.aiAdvisor) return hidden();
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

  const current = await status();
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

  const solution = parsed.data.solution ? solutionBySlug(parsed.data.solution) : undefined;
  const domain = parsed.data.domain ? domainById(parsed.data.domain as DomainId) : undefined;
  const page = domain ? { domainId: domain.id, domainName: domain.name, tab: parsed.data.tab } : undefined;
  const actionsFor = (reply: string) =>
    buildAdvisorActions({ reply, domain: domain?.id, tab: parsed.data.tab, solution: solution?.slug });

  // Retrieval-augmented path when approved knowledge has been published.
  if (current.knowledge.publishedChunks > 0) {
    const out = await answerQuestion({
      messages: parsed.data.messages,
      solution: solution ? { slug: solution.slug, name: solution.name } : undefined,
      page,
      scope: "published",
      channel: "public",
      clientHash: hashClient(clientKey(request)),
    });
    if (out.error || !out.reply) {
      return fail(503, "unavailable", "The AI Advisor is temporarily unavailable. Please try again later.");
    }
    return Response.json({ reply: out.reply, references: out.references, actions: actionsFor(out.reply) }, { headers: noStore });
  }

  const kb = knowledgeBase(config.includeDraft);
  const result = await askClaude({
    config,
    system: systemInstructions(renderKnowledge(kb.documents)),
    context: contextInstructions(solution ? { name: solution.name, slug: solution.slug } : undefined, page),
    messages: parsed.data.messages,
  });

  if (result.kind === "answer") {
    return Response.json({ reply: result.text, actions: actionsFor(result.text) }, { headers: noStore });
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
