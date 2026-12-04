"use client";

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: Record<string, unknown> = {}) {
    super(message);
  }
}

/**
 * Fetch wrapper for the administration API. Sends the portal header that the
 * server requires on every mutating request, and returns parsed JSON.
 */
export async function adminFetch<T = Record<string, unknown>>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("x-kb-admin", "1");
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }
  const res = await fetch(url, { ...init, headers, body, cache: "no-store", credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401 && !/\/api\/admin\/auth\/(login|verify)$/.test(url)) {
    window.dispatchEvent(new Event("kb:unauthorized"));
  }
  if (!res.ok) throw new ApiError(data.error ?? statusMessage(res.status), res.status, data as Record<string, unknown>);
  return data;
}

function statusMessage(status: number): string {
  if (status === 413) return "The upload is too large.";
  if (status === 429) return "Too many requests. Wait a moment and try again.";
  if (status === 502 || status === 503 || status === 504)
    return "The server did not respond. Wait a minute and try again; if it repeats, upload fewer or smaller files.";
  return `Request failed (${status}).`;
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)) : "";

export const formatBytes = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
