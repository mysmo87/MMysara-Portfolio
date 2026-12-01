import { promises as fs } from "node:fs";
import path from "node:path";
import { kbConfig } from "./config";
import { decrypt, encrypt } from "./crypto";
import { privateDb } from "./db";

/**
 * Private, encrypted storage for original uploaded files. Files are encrypted
 * with AES-256-GCM before they are stored and are never served to public
 * visitors. They are kept either in the private database (default with
 * PostgreSQL, so the web server holds no state and backups include them) or
 * as files under KB_DATA_DIR (default with the embedded database).
 */
const dir = () => path.join(kbConfig().dataDir, "private", "originals");

function checkKey(key: string) {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw new Error("Invalid storage key.");
}

const fileFor = (key: string) => {
  checkKey(key);
  return path.join(dir(), `${key}.enc`);
};

export async function storeOriginal(key: string, data: Buffer): Promise<void> {
  checkKey(key);
  const sealed = encrypt(data);
  if (kbConfig().originalsStorage === "database") {
    const db = await privateDb();
    await db.query(
      "INSERT INTO original_files (key, data) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data",
      [key, sealed],
    );
    return;
  }
  await fs.mkdir(dir(), { recursive: true, mode: 0o700 });
  await fs.writeFile(fileFor(key), sealed, { mode: 0o600 });
}

export async function readOriginal(key: string): Promise<Buffer> {
  checkKey(key);
  if (kbConfig().originalsStorage === "database") {
    const db = await privateDb();
    const [row] = await db.query<{ data: string }>("SELECT data FROM original_files WHERE key = $1", [key]);
    if (!row) throw new Error("The original file is no longer stored.");
    return decrypt(row.data);
  }
  return decrypt(await fs.readFile(fileFor(key), "utf8"));
}

/** Removes the original from both locations, so a storage change never leaves copies behind. */
export async function deleteOriginal(key: string): Promise<void> {
  checkKey(key);
  const db = await privateDb();
  await db.query("DELETE FROM original_files WHERE key = $1", [key]);
  await fs.rm(fileFor(key), { force: true });
}
