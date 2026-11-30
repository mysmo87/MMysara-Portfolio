/** AI Advisor configuration, read on the server only. */
export type Effort = "low" | "medium" | "high";

export interface AdvisorConfig {
  provider: "anthropic" | "none";
  apiKeyPresent: boolean;
  model: string;
  effort: Effort;
  maxTokens: number;
  serverFallback: boolean;
  includeDraft: boolean;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  dailyCap: number;
}

const int = (value: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : fallback;
};

export function advisorConfig(): AdvisorConfig {
  const env = process.env;
  const effort = env.ADVISOR_EFFORT;
  return {
    provider: env.ADVISOR_PROVIDER === "anthropic" ? "anthropic" : "none",
    apiKeyPresent: Boolean(env.ANTHROPIC_API_KEY?.trim()),
    model: env.ADVISOR_MODEL?.trim() || "claude-opus-5-5",
    effort: effort === "low" || effort === "high" ? effort : "medium",
    maxTokens: int(env.ADVISOR_MAX_TOKENS, 8000, 1024, 32000),
    serverFallback: env.ADVISOR_SERVER_FALLBACK !== "false",
    includeDraft: env.ADVISOR_INCLUDE_DRAFT_KNOWLEDGE === "true",
    rateLimitMax: int(env.ADVISOR_RATE_LIMIT_MAX, 12, 1, 1000),
    rateLimitWindowMs: int(env.ADVISOR_RATE_LIMIT_WINDOW_SECONDS, 600, 10, 86_400) * 1000,
    dailyCap: int(env.ADVISOR_DAILY_REQUEST_CAP, 500, 1, 1_000_000),
  };
}

export const isConfigured = (c: AdvisorConfig) => c.provider === "anthropic" && c.apiKeyPresent;
