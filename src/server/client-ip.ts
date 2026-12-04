import { isIP } from "node:net";

/**
 * Identifies the visitor's network address for rate limits, login throttling
 * and audit hashes.
 *
 * The first X-Forwarded-For entry is chosen by the client and must never be
 * trusted: proxies append to the header, they do not replace it. Instead:
 *
 * 1. CLIENT_IP_HEADER names a header that the hosting edge overwrites on every
 *    request (on Render, which sits behind Cloudflare: True-Client-IP).
 * 2. Otherwise, or when that header is missing, the entry that the outermost
 *    trusted proxy appended is used: TRUSTED_PROXY_HOPS counts entries from the
 *    right of X-Forwarded-For (default 1, the address seen by the nearest
 *    proxy). A client can only add entries on the left, so it cannot choose
 *    this value.
 */
export interface ClientAddressOptions {
  header?: string;
  hops?: number;
}

export function clientAddressOptions(env: Record<string, string | undefined> = process.env): ClientAddressOptions {
  const header = env.CLIENT_IP_HEADER?.trim().toLowerCase() || undefined;
  const hops = Number(env.TRUSTED_PROXY_HOPS ?? "1");
  return { header, hops: Number.isInteger(hops) && hops >= 1 && hops <= 10 ? hops : 1 };
}

const clean = (value: string | null | undefined): string | null => {
  if (!value) return null;
  let v = value.trim();
  // "[2001:db8::1]:443" or "203.0.113.5:51234"
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(v);
  if (bracketed) v = bracketed[1];
  else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(v)) v = v.slice(0, v.lastIndexOf(":"));
  if (v.toLowerCase().startsWith("::ffff:") && isIP(v.slice(7)) === 4) v = v.slice(7);
  return isIP(v) ? v.toLowerCase() : null;
};

let warnedMissingHeader = false;

export function clientAddress(headers: Headers, options: ClientAddressOptions = clientAddressOptions()): string {
  if (options.header) {
    const fromEdge = clean(headers.get(options.header)?.split(",")[0]);
    if (fromEdge) return fromEdge;
    if (!warnedMissingHeader) {
      warnedMissingHeader = true;
      console.warn(`[client-ip] ${options.header} is configured but missing or invalid; falling back to the trusted X-Forwarded-For hop.`);
    }
  }
  const entries = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  const hops = options.hops ?? 1;
  if (entries.length > 0) {
    const fromProxy = clean(entries[Math.max(0, entries.length - hops)]);
    if (fromProxy) return fromProxy;
  }
  return "unidentified";
}
