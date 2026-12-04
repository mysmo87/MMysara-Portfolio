"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { adminFetch, ApiError } from "./api";
import { AdminSessionContext, type AdminSession } from "./AdminContext";
import { Button, Notice } from "./ui";

const NAV = [
  { href: "/admin", label: "Dashboard", permission: "dashboard:read" },
  { href: "/admin/documents", label: "Documents", permission: "documents:read" },
  { href: "/admin/dictionary", label: "Confidential dictionary", permission: "dictionary:read" },
  { href: "/admin/playground", label: "Testing playground", permission: "playground:use" },
  { href: "/admin/audit", label: "Audit log", permission: "audit:read" },
  { href: "/admin/security", label: "Account security", permission: "dashboard:read" },
];

/** One-time message left by the sign-in screen (for example, recovery codes running low). */
function takeNotice(): string | null {
  try {
    const message = sessionStorage.getItem("kb:notice");
    sessionStorage.removeItem("kb:notice");
    return message;
  } catch {
    return null;
  }
}

/**
 * Full page load to the sign-in page. Client-side navigation would keep
 * portal pages (document text, review state) alive in memory after sign-out.
 */
const leavePortal = () => window.location.replace("/admin/login");

/** Private administration shell: session check, navigation and sign-out. */
export function AdminShell({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [problem, setProblem] = useState<"unconfigured" | "error" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onUnauthorized = () => leavePortal();
    window.addEventListener("kb:unauthorized", onUnauthorized);
    return () => window.removeEventListener("kb:unauthorized", onUnauthorized);
  }, []);

  useEffect(() => {
    adminFetch<AdminSession>("/api/admin/auth/session")
      .then((s) => {
        setSession(s);
        setNotice(takeNotice());
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 503) setProblem("unconfigured");
        else if (!(err instanceof ApiError && err.status === 401)) setProblem("error");
      });
  }, []);

  const logout = async () => {
    await adminFetch("/api/admin/auth/logout", { method: "POST" }).catch(() => {});
    leavePortal();
  };

  if (problem === "unconfigured") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24">
        <Notice tone="warn">
          The knowledge base is not configured on this server. Set the keys described in <code>docs/RAG_SETUP.md</code> and restart.
        </Notice>
      </div>
    );
  }
  if (problem === "error") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24">
        <Notice tone="error">The administration portal could not be loaded. Please try again.</Notice>
      </div>
    );
  }
  if (!session) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-muted">Verifying session</div>;
  }

  return (
    <AdminSessionContext.Provider value={session}>
      <div className="flex min-h-dvh flex-col lg:flex-row">
        <aside className="border-b border-line bg-abyss/70 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col px-4 py-5">
            <Link href="/admin" className="flex items-center gap-3 px-2">
              <span className="text-gold-gradient text-2xl font-bold tracking-[-0.06em]">MM.</span>
              <span className="text-[13px] leading-tight text-silver">
                Knowledge Base
                <br />
                Administration
              </span>
            </Link>
            <nav aria-label="Administration" className="mt-6 flex gap-1 overflow-x-auto lg:flex-col">
              {NAV.filter((n) => session.permissions.includes(n.permission)).map((n) => {
                const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`shrink-0 rounded-lg px-3 py-2 text-[13px] transition-colors ${active ? "bg-gold/10 text-gold" : "text-silver hover:bg-navy hover:text-ivory"}`}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto hidden border-t border-line pt-4 lg:block">
              <p className="truncate text-[13px] text-ivory">{session.user.name}</p>
              <p className="meta mt-0.5">{session.user.role}</p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={logout}>
                  Sign out
                </Button>
                <Link href="/" className="inline-flex items-center px-2 text-[12px] text-muted hover:text-silver">
                  Website
                </Link>
              </div>
            </div>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8">
          <div className="mb-4 flex items-center justify-end gap-3 lg:hidden">
            <span className="text-xs text-muted">{session.user.email}</span>
            <Button variant="secondary" onClick={logout}>
              Sign out
            </Button>
          </div>
          {notice && (
            <div className="mb-5">
              <Notice tone="warn">
                {notice}{" "}
                <button type="button" className="ml-1 underline underline-offset-2" onClick={() => setNotice(null)}>
                  Dismiss
                </button>
              </Notice>
            </div>
          )}
          {children}
        </main>
      </div>
    </AdminSessionContext.Provider>
  );
}
