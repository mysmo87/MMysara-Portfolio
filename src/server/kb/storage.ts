import { promises as fs } from "node:fs";
import path from "node:path";
import { kbConfig } from "./config";
import { decrypt, encrypt } from "./crypto";

/**
 * Private, encrypted storage for original uploaded files. Files are written
 * encrypted with AES-256-GCM and never served to public visitors.
 */
const dir = () => path.join(kbConfig().dataDir, "private", "originals");
const fileFor = (key: string) => {
  if (!/^[a-f0-9-]{36}$/.test(key)) throw new Error("Invalid storage key.");
  return path.join(dir(), `${key}.enc`);
};

export async function storeOriginal(key: string, data: Buffer): Promise<void> {
  await fs.mkdir(dir(), { recursive: true, mode: 0o700 });
  await fs.writeFile(fileFor(key), encrypt(data), { mode: 0o600 });
}

export async function readOriginal(key: string): Promise<Buffer> {
  return decrypt(await fs.readFile(fileFor(key), "utf8"));
}

export async function deleteOriginal(key: string): Promise<void> {
  await fs.rm(fileFor(key), { force: true });
}
