import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { kbConfig } from "./config";

/**
 * Encryption for private material (original documents, original text,
 * confidential dictionary terms) and keyed fingerprints that let the public
 * pipeline recognise confidential phrases without ever holding them.
 */

function requireKey(kind: "encryption" | "fingerprint" | "session"): Buffer {
  const k = kbConfig().keys[kind];
  if (!k) throw new Error(`Knowledge base ${kind} key is not configured.`);
  return k;
}

/** AES-256-GCM. Output: "v1:" + base64(iv | tag | ciphertext). */
export function encrypt(plain: string | Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", requireKey("encryption"), iv);
  const body = Buffer.concat([cipher.update(typeof plain === "string" ? Buffer.from(plain, "utf8") : plain), cipher.final()]);
  return `v1:${Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64")}`;
}

export function decrypt(token: string): Buffer {
  if (!token.startsWith("v1:")) throw new Error("Unsupported ciphertext format.");
  const raw = Buffer.from(token.slice(3), "base64");
  const decipher = createDecipheriv("aes-256-gcm", requireKey("encryption"), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
}

export const encryptText = (s: string) => encrypt(s);
export const decryptText = (token: string) => decrypt(token).toString("utf8");
export const encryptJson = (v: unknown) => encrypt(JSON.stringify(v));
export const decryptJson = <T>(token: string): T => JSON.parse(decryptText(token)) as T;

/** Arabic and Latin normalisation used for matching and fingerprints. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function fingerprint(phrase: string): string {
  return createHmac("sha256", requireKey("fingerprint")).update(normalizeText(phrase)).digest("hex").slice(0, 40);
}

export function hashClient(value: string): string {
  return createHmac("sha256", requireKey("session")).update(`client:${value}`).digest("hex").slice(0, 24);
}

/** Keyed hash for single-use secrets such as recovery codes: a database copy alone cannot be brute-forced. */
export function secretHash(purpose: string, value: string): string {
  return createHmac("sha256", requireKey("session")).update(`${purpose}:${value}`).digest("hex");
}

export function sign(value: string): string {
  return createHmac("sha256", requireKey("session")).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export const newId = () => crypto.randomUUID();
