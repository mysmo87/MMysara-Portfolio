"use client";

import { useEffect, useState } from "react";
import { adminFetch, formatDate } from "./api";
import { Empty, Notice, PageTitle, Panel } from "./ui";

interface Event { id: string; at: string; actor_email: string | null; role: string | null; action: string; target_type: string | null; target_id: string | null; details: Record<string, unknown> }

export function AuditPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    adminFetch<{ events: Event[] }>("/api/admin/audit").then((r) => setEvents(r.events)).catch((e) => setError(e.message));
  }, []);
  return (
    <div className="space-y-6">
      <PageTitle title="Audit log" subtitle="Every sign-in, upload, decision, approval, publication, deletion and maintenance action." />
      {error && <Notice tone="error">{error}</Notice>}
      <Panel>
        {events.length === 0 ? (
          <Empty>No events yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-2 py-2 font-medium">Time</th>
                  <th className="px-2 py-2 font-medium">Actor</th>
                  <th className="px-2 py-2 font-medium">Action</th>
                  <th className="px-2 py-2 font-medium">Target</th>
                  <th className="px-2 py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id} className="border-t border-line align-top">
                    <td className="whitespace-nowrap px-2 py-1.5 text-muted">{formatDate(e.at)}</td>
                    <td className="px-2 py-1.5 text-silver">{e.actor_email ?? "anonymous"}{e.role && <span className="text-muted"> ({e.role})</span>}</td>
                    <td className="px-2 py-1.5 text-ivory">{e.action}</td>
                    <td className="px-2 py-1.5 font-mono text-[11px] text-muted">{e.target_type}{e.target_id ? `:${e.target_id.slice(0, 8)}` : ""}</td>
                    <td className="px-2 py-1.5 font-mono text-[11px] text-muted">{JSON.stringify(e.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
