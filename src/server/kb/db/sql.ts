import type { PGlite } from "@electric-sql/pglite";
import type { Pool, PoolClient } from "pg";

/** Minimal SQL interface shared by PGlite (embedded) and PostgreSQL (pg). */
export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  exec(text: string): Promise<void>;
  transaction<T>(fn: (tx: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openPglite(dataDir: string | null, withVector: boolean): Promise<Sql> {
  const { PGlite } = await import("@electric-sql/pglite");
  const extensions = withVector ? { vector: (await import("@electric-sql/pglite-pgvector")).vector } : undefined;
  const db: PGlite = dataDir ? new PGlite(dataDir, { extensions }) : new PGlite({ extensions });
  await db.waitReady;

  const wrap = (q: Pick<PGlite, "query" | "exec">): Omit<Sql, "transaction" | "close"> => ({
    async query<T>(text: string, params: unknown[] = []) {
      return (await q.query<T>(text, params)).rows;
    },
    async exec(text: string) {
      await q.exec(text);
    },
  });

  const base = wrap(db);
  return {
    ...base,
    async transaction<T>(fn: (tx: Sql) => Promise<T>) {
      return db.transaction(async (tx) => {
        const inner = wrap(tx as unknown as PGlite);
        return fn({ ...inner, transaction: (f) => f({ ...inner } as Sql), close: async () => {} } as Sql);
      });
    },
    async close() {
      await db.close();
    },
  };
}

export async function openPostgres(url: string): Promise<Sql> {
  const pg = await import("pg");
  const pool: Pool = new pg.default.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 30_000 });
  // An idle connection can drop when the database restarts for maintenance.
  // Without this handler the error event would crash the server process.
  pool.on("error", (err) => console.error(`[kb] database connection error: ${err.message.slice(0, 200)}`));

  const clientSql = (client: PoolClient): Sql => ({
    async query<T>(text: string, params: unknown[] = []) {
      return (await client.query(text, params)).rows as T[];
    },
    async exec(text: string) {
      await client.query(text);
    },
    transaction: (fn) => fn(clientSql(client)),
    close: async () => {},
  });

  return {
    async query<T>(text: string, params: unknown[] = []) {
      return (await pool.query(text, params)).rows as T[];
    },
    async exec(text: string) {
      await pool.query(text);
    },
    async transaction<T>(fn: (tx: Sql) => Promise<T>) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn(clientSql(client));
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}

/** Applies numbered migrations once, in order. */
export async function migrate(sql: Sql, migrations: string[]): Promise<void> {
  await sql.exec("CREATE TABLE IF NOT EXISTS kb_migrations (version int PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await sql.query<{ version: number }>("SELECT version FROM kb_migrations")).map((r) => r.version));
  for (let i = 0; i < migrations.length; i++) {
    const version = i + 1;
    if (done.has(version)) continue;
    await sql.transaction(async (tx) => {
      // Serialise migrations when several processes start at once.
      await tx.query("SELECT pg_advisory_xact_lock(7340011)");
      const applied = await tx.query("SELECT 1 FROM kb_migrations WHERE version = $1", [version]);
      if (applied.length) return;
      await tx.exec(migrations[i]);
      await tx.query("INSERT INTO kb_migrations (version) VALUES ($1)", [version]);
    });
  }
}
