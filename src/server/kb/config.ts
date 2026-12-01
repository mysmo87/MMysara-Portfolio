import path from "node:path";

/**
 * Knowledge base configuration, read from the environment on the server only.
 * See .env.example and docs/RAG_ARCHITECTURE.md.
 */

export type DbProvider = "pglite" | "postgres";
export type EmbeddingProvider = "local-hash" | "voyage" | "openai-compatible";

export interface KbConfig {
  dataDir: string;
  database: {
    provider: DbProvider;
    privateUrl?: string;
    indexUrl?: string;
    privateDir: string;
    indexDir: string;
  };
  keys: {
    encryption: Buffer | null;
    fingerprint: Buffer | null;
    session: Buffer | null;
  };
  embedding: {
    provider: EmbeddingProvider;
    model: string;
    dimensions: number;
    url?: string;
    apiKey?: string;
  };
  limits: {
    maxUploadBytes: number;
    maxFilesPerUpload: number;
    /** Largest upload request accepted; the portal splits bigger selections into batches. */
    maxRequestBytes: number;
    maxExtractedChars: number;
  };
  ocr: { enabled: boolean; languages: string; maxPages: number };
  /** Where encrypted originals are kept: the private database or local files. */
  originalsStorage: "database" | "filesystem";
  /** Run the ingestion worker inside the web server (single instance hosting). */
  inProcessWorker: boolean;
  malwareScanner: "builtin" | "clamav";
  aiAssistSanitization: boolean;
  rerank: "none" | "llm";
  retention: { originalsDays: number | null; tracesDays: number };
  sessionHours: number;
}

const int = (value: string | undefined, fallback: number, min: number, max: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? Math.floor(n) : fallback;
};

/** Keys are 32 random bytes, base64 encoded. Generate with `npm run kb:keys`. */
function key(value: string | undefined): Buffer | null {
  if (!value?.trim()) return null;
  try {
    const buf = Buffer.from(value.trim(), "base64");
    return buf.length === 32 ? buf : null;
  } catch {
    return null;
  }
}

export function kbConfig(env: NodeJS.ProcessEnv = process.env): KbConfig {
  // Excluded from build file tracing so private data is never bundled into server output.
  const dataDir = path.resolve(/* turbopackIgnore: true */ process.cwd(), env.KB_DATA_DIR || ".data/kb");
  const provider: DbProvider = env.KB_DATABASE_PROVIDER === "postgres" ? "postgres" : "pglite";
  const embeddingProvider = (["voyage", "openai-compatible"] as const).find((p) => p === env.KB_EMBEDDING_PROVIDER) ?? "local-hash";
  const defaultDims = embeddingProvider === "local-hash" ? 512 : 1024;
  const retentionDays = Number(env.KB_ORIGINALS_RETENTION_DAYS);

  return {
    dataDir,
    database: {
      provider,
      privateUrl: env.KB_PRIVATE_DATABASE_URL,
      indexUrl: env.KB_INDEX_DATABASE_URL,
      privateDir: path.join(dataDir, "private-db"),
      indexDir: path.join(dataDir, "index-db"),
    },
    keys: {
      encryption: key(env.KB_ENCRYPTION_KEY),
      fingerprint: key(env.KB_FINGERPRINT_KEY),
      session: key(env.ADMIN_SESSION_SECRET),
    },
    embedding: {
      provider: embeddingProvider,
      model: env.KB_EMBEDDING_MODEL || (embeddingProvider === "voyage" ? "voyage-3.5" : embeddingProvider === "local-hash" ? "hash-v1" : ""),
      dimensions: int(env.KB_EMBEDDING_DIMENSIONS, defaultDims, 64, 4096),
      url: env.KB_EMBEDDING_URL,
      apiKey: env.KB_EMBEDDING_API_KEY || env.VOYAGE_API_KEY,
    },
    limits: {
      maxUploadBytes: int(env.KB_MAX_UPLOAD_MB, 25, 1, 200) * 1024 * 1024,
      maxFilesPerUpload: int(env.KB_MAX_FILES_PER_UPLOAD, 20, 1, 100),
      maxRequestBytes:
        Math.max(int(env.KB_MAX_UPLOAD_MB, 25, 1, 200), int(env.KB_MAX_REQUEST_MB, 60, 1, 400)) * 1024 * 1024 + 1024 * 1024,
      maxExtractedChars: 2_000_000,
    },
    ocr: {
      enabled: env.KB_OCR_ENABLED !== "false",
      languages: /^[a-z_+]+$/.test(env.KB_OCR_LANGUAGES ?? "") ? env.KB_OCR_LANGUAGES! : "eng+ara",
      maxPages: int(env.KB_OCR_MAX_PAGES, 30, 1, 500),
    },
    originalsStorage:
      env.KB_ORIGINALS_STORAGE === "database" || env.KB_ORIGINALS_STORAGE === "filesystem"
        ? env.KB_ORIGINALS_STORAGE
        : provider === "postgres"
          ? "database"
          : "filesystem",
    inProcessWorker: env.KB_INPROCESS_WORKER !== "false",
    malwareScanner: env.KB_MALWARE_SCANNER === "clamav" ? "clamav" : "builtin",
    aiAssistSanitization: env.KB_SANITIZATION_AI_ASSIST === "true",
    rerank: env.KB_RERANK === "llm" ? "llm" : "none",
    retention: {
      originalsDays: Number.isFinite(retentionDays) && retentionDays > 0 ? Math.floor(retentionDays) : null,
      tracesDays: int(env.KB_TRACE_RETENTION_DAYS, 90, 1, 3650),
    },
    sessionHours: int(env.ADMIN_SESSION_HOURS, 8, 1, 72),
  };
}

/** Problems that prevent the private knowledge base from running. */
export function kbConfigProblems(config: KbConfig = kbConfig()): string[] {
  const problems: string[] = [];
  if (!config.keys.encryption) problems.push("KB_ENCRYPTION_KEY is missing or not 32 bytes (base64).");
  if (!config.keys.fingerprint) problems.push("KB_FINGERPRINT_KEY is missing or not 32 bytes (base64).");
  if (!config.keys.session) problems.push("ADMIN_SESSION_SECRET is missing or not 32 bytes (base64).");
  if (config.database.provider === "postgres") {
    if (!config.database.privateUrl) problems.push("KB_PRIVATE_DATABASE_URL is required for the postgres provider.");
    if (!config.database.indexUrl) problems.push("KB_INDEX_DATABASE_URL is required for the postgres provider.");
  }
  if (config.embedding.provider !== "local-hash" && !config.embedding.apiKey && config.embedding.provider === "voyage") {
    problems.push("VOYAGE_API_KEY (or KB_EMBEDDING_API_KEY) is required for the voyage embedding provider.");
  }
  if (config.embedding.provider === "openai-compatible" && !config.embedding.url) {
    problems.push("KB_EMBEDDING_URL is required for the openai-compatible embedding provider.");
  }
  return problems;
}

/**
 * True when some knowledge base settings are present but others are missing
 * or invalid: a deployment mistake rather than a site without a knowledge base.
 */
export function kbPartiallyConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  const names = ["KB_ENCRYPTION_KEY", "KB_FINGERPRINT_KEY", "ADMIN_SESSION_SECRET", "KB_PRIVATE_DATABASE_URL", "KB_INDEX_DATABASE_URL"];
  return names.some((n) => env[n]?.trim()) || env.KB_DATABASE_PROVIDER === "postgres";
}
