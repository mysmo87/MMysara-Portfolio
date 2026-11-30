import Anthropic from "@anthropic-ai/sdk";
import type { AdvisorConfig } from "./config";

export type ProviderResult =
  | { kind: "answer"; text: string }
  | { kind: "declined" }
  | { kind: "error"; retryable: boolean };

interface ProviderInput {
  config: AdvisorConfig;
  system: string;
  context: string | null;
  messages: { role: "user" | "assistant"; content: string }[];
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 90_000 }));

/**
 * Calls Claude with the approved knowledge as a cached system block.
 * The API key is read from ANTHROPIC_API_KEY on the server and never sent to
 * the browser.
 */
export async function askClaude({ config, system, context, messages }: ProviderInput): Promise<ProviderResult> {
  const systemBlocks: Anthropic.Beta.Messages.BetaTextBlockParam[] = [
    { type: "text", text: system, cache_control: { type: "ephemeral" } },
  ];
  if (context) systemBlocks.push({ type: "text", text: context });

  try {
    const stream = getClient().beta.messages.stream({
      model: config.model,
      max_tokens: config.maxTokens,
      output_config: { effort: config.effort },
      system: systemBlocks,
      messages,
      // Server-side fallback re-runs a policy decline on Anthropic's
      // recommended fallback model within the same call.
      ...(config.serverFallback
        ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
        : {}),
    });
    const response = await stream.finalMessage();

    if (response.stop_reason === "refusal") return { kind: "declined" };

    const text = response.content
      .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    if (!text) return { kind: "error", retryable: true };
    return { kind: "answer", text };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error("[advisor] provider credentials rejected");
      return { kind: "error", retryable: false };
    }
    if (error instanceof Anthropic.BadRequestError) {
      console.error(`[advisor] request rejected: ${error.message.slice(0, 200)}`);
      return { kind: "error", retryable: false };
    }
    if (error instanceof Anthropic.RateLimitError) {
      console.warn("[advisor] provider rate limited");
      return { kind: "error", retryable: true };
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`[advisor] provider error ${error.status}`);
      return { kind: "error", retryable: true };
    }
    console.error("[advisor] provider unavailable");
    return { kind: "error", retryable: true };
  }
}
