import { mkdirSync } from "node:fs";
import { kbConfig, kbConfigProblems } from "../config";
import { indexMigrations, privateMigrations } from "./schema";
import { migrate, openPglite, openPostgres, type Sql } from "./sql";

interface Databases {
  privateDb: Promise<Sql> | null;
  indexDb: Promise<Sql> | null;
}

const g = globalThis as typeof globalThis & { __kbDatabases?: Databases; __kbTestOverrides?: Partial<Record<"private" | "index", string | null>> };
const dbs: Databases = (g.__kbDatabases ??= { privateDb: null, indexDb: null });

export class KbNotConfiguredError extends Error {
  constructor(public problems: string[]) {
    super(`Knowledge base is not configured: ${problems.join(" ")}`);
  }
}

function assertConfigured() {
  const problems = kbConfigProblems();
  if (problems.length) throw new KbNotConfiguredError(problems);
}

async function open(role: "private" | "index"): Promise<Sql> {
  const config = kbConfig();
  const override = g.__kbTestOverrides?.[role];
  let sql: Sql;
  if (override !== undefined) {
    sql = override?.startsWith("postgres") ? await openPostgres(override) : await openPglite(override, role === "index");
  } else if (config.database.provider === "postgres") {
    sql = await openPostgres(role === "private" ? config.database.privateUrl! : config.database.indexUrl!);
  } else {
    const dir = role === "private" ? config.database.privateDir : config.database.indexDir;
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    sql = await openPglite(dir, role === "index");
  }
  if (role === "private") {
    await migrate(sql, privateMigrations);
  } else {
    await migrate(sql, indexMigrations(config.embedding.dimensions));
    await sql.query(
      "INSERT INTO index_meta (key, value) VALUES ('embedding', $1) ON CONFLICT (key) DO NOTHING",
      [`${config.embedding.provider}:${config.embedding.model}:${config.embedding.dimensions}`],
    );
  }
  return sql;
}

/** Private processing database (administration and ingestion only). */
export function privateDb(): Promise<Sql> {
  assertConfigured();
  return (dbs.privateDb ??= open("private").catch((err) => {
    dbs.privateDb = null;
    throw err;
  }));
}

/** Public-facing knowledge index (approved, sanitized chunks only). */
export function indexDb(): Promise<Sql> {
  assertConfigured();
  return (dbs.indexDb ??= open("index").catch((err) => {
    dbs.indexDb = null;
    throw err;
  }));
}

/** Embedding settings the index was built with, and whether they match the current configuration. */
export async function indexEmbeddingStatus() {
  const config = kbConfig();
  const current = `${config.embedding.provider}:${config.embedding.model}:${config.embedding.dimensions}`;
  const rows = await (await indexDb()).query<{ value: string }>("SELECT value FROM index_meta WHERE key = 'embedding'");
  const built = rows[0]?.value ?? current;
  return { built, current, compatible: built === current };
}

/** Test hook: use in-memory or explicit databases, and reset cached connections. */
export async function configureTestDatabases(overrides: Partial<Record<"private" | "index", string | null>>) {
  await closeDatabases();
  g.__kbTestOverrides = overrides;
}

export async function closeDatabases() {
  const [p, i] = [dbs.privateDb, dbs.indexDb];
  dbs.privateDb = null;
  dbs.indexDb = null;
  await Promise.all([p, i].map(async (d) => d && (await d.catch(() => null))?.close().catch(() => {})));
}
