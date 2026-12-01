"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "./AdminContext";
import { adminFetch, formatDate } from "./api";
import { Badge, Button, Empty, Notice, PageTitle, Panel, Stat } from "./ui";

type Level = "sufficient" | "limited" | "gap";
interface Cell { count: number; level: Level }
interface DashboardData {
  totals: Record<"documents" | "approved" | "published" | "pendingReview" | "processing" | "rejected" | "archived" | "failed", number>;
  chunks: { indexed: number; published: number };
  detections: { total: number; unresolved: number; byCategory: Record<string, number> };
  coverage: { slug: string; name: string; domain: string; total: number; business: Cell; technical: Cell; implementation: Cell }[];
  gaps: string[];
  faqs: { question: string; count: number }[];
  unanswered: { question: string; at: string; channel: string }[];
  retrieval: { questions: number; answered: number; insufficientRate: number; averageTopSimilarity: number; approvedAnswers: number; rejectedAnswers: number };
  sanitizationFailures: { processingOrIndexing: number; guardInterventions: number; withheld: number };
  lastRegression: { at: string; passed: number; failed: number } | null;
  lastUpdate: string | null;
  embedding: { built: string; current: string; compatible: boolean };
  llmConfigured: boolean;
}

const LEVEL_STYLE: Record<Level, string> = {
  sufficient: "bg-gold/15 text-gold border-gold/40",
  limited: "bg-silver/10 text-silver border-silver/30",
  gap: "bg-signal-red/10 text-[#ff9a9d] border-signal-red/40",
};

function CoverageCell({ cell }: { cell: Cell }) {
  return (
    <td className="px-2 py-1.5">
      <span className={`inline-flex min-w-[5.5rem] items-center justify-between gap-2 rounded-md border px-2 py-1 text-[11px] ${LEVEL_STYLE[cell.level]}`}>
        <span className="capitalize">{cell.level}</span>
        <span className="tabular-nums">{cell.count}</span>
      </span>
    </td>
  );
}

export function Dashboard() {
  const { can } = useAdmin();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    adminFetch<DashboardData>("/api/admin/dashboard").then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const maintenance = async (action: string) => {
    setBusy(action);
    setMessage(null);
    try {
      const r = await adminFetch<{ queued?: number; purged?: number; documents?: number }>("/api/admin/maintenance", { method: "POST", json: { action } });
      setMessage(
        action === "retention"
          ? `Retention applied. Originals removed: ${r.purged ?? 0}.`
          : action === "rebuild-fingerprints"
            ? `Output protection rebuilt from ${r.documents ?? 0} document(s).`
            : `Re-indexing queued for ${r.queued ?? 0} document(s).`,
      );
      load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="text-sm text-muted">Loading dashboard</p>;
  const t = data.totals;

  return (
    <div className="space-y-6">
      <PageTitle
        title="Knowledge base"
        subtitle={`Last knowledge base update: ${formatDate(data.lastUpdate) || "none yet"}`}
        actions={
          <Link href="/admin/documents" className="rounded-lg border border-gold bg-gold px-3.5 py-2 text-[13px] font-medium text-midnight">
            Upload documents
          </Link>
        }
      />
      {!data.llmConfigured && <Notice tone="warn">No language model is configured, so the public AI Advisor stays in its prototype state. Retrieval can still be tested in the playground.</Notice>}
      {!data.embedding.compatible && (
        <Notice tone="warn">
          The index was built with <code>{data.embedding.built}</code> but the server is configured for <code>{data.embedding.current}</code>. Rebuild the index to continue.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Uploaded documents" value={t.documents} hint={`${t.processing} processing, ${t.failed} failed`} />
        <Stat label="Approved documents" value={t.approved} hint={`${t.published} published`} tone="gold" />
        <Stat label="Pending review" value={t.pendingReview} tone={t.pendingReview ? "red" : undefined} />
        <Stat label="Indexed chunks" value={data.chunks.indexed + data.chunks.published} hint={`${data.chunks.published} published to the advisor`} />
        <Stat label="Detected entities" value={data.detections.total} hint={`${data.detections.unresolved} awaiting a decision`} />
        <Stat label="Sanitization failures" value={data.sanitizationFailures.processingOrIndexing} hint="Processing or indexing stopped" tone={data.sanitizationFailures.processingOrIndexing ? "red" : undefined} />
        <Stat label="Output interventions" value={data.sanitizationFailures.guardInterventions} hint={`${data.sanitizationFailures.withheld} answers withheld`} />
        <Stat label="Retrieval coverage" value={`${100 - data.retrieval.insufficientRate}%`} hint={`${data.retrieval.questions} questions, average top similarity ${data.retrieval.averageTopSimilarity}`} />
      </div>

      <Panel title="Knowledge coverage matrix" actions={<span className="text-xs text-muted">Sufficient: 3 or more approved chunks</span>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="text-xs text-muted">
                <th className="px-2 py-2 font-medium">Solution</th>
                <th className="px-2 py-2 font-medium">Business</th>
                <th className="px-2 py-2 font-medium">Technical</th>
                <th className="px-2 py-2 font-medium">Implementation</th>
                <th className="px-2 py-2 text-right font-medium">Chunks</th>
              </tr>
            </thead>
            <tbody>
              {data.coverage.map((c) => (
                <tr key={c.slug} className="border-t border-line">
                  <td className="px-2 py-1.5 text-[13px] text-ivory">{c.name}</td>
                  <CoverageCell cell={c.business} />
                  <CoverageCell cell={c.technical} />
                  <CoverageCell cell={c.implementation} />
                  <td className="px-2 py-1.5 text-right tabular-nums text-silver">{c.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Knowledge gaps">
          {data.gaps.length ? (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto text-[13px] text-silver">
              {data.gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          ) : (
            <Empty>No gaps: every solution has sufficient knowledge.</Empty>
          )}
        </Panel>
        <Panel title="Detected entities by category">
          {Object.keys(data.detections.byCategory).length ? (
            <div className="flex flex-wrap gap-2">
              {Object.entries(data.detections.byCategory)
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => (
                  <Badge key={k}>
                    {k}: {v}
                  </Badge>
                ))}
            </div>
          ) : (
            <Empty>No detections yet.</Empty>
          )}
        </Panel>
        <Panel title="Frequently asked questions (public)">
          {data.faqs.length ? (
            <ol className="space-y-1.5 text-[13px] text-silver">
              {data.faqs.map((f) => (
                <li key={f.question} className="flex justify-between gap-4">
                  <span>{f.question}</span>
                  <span className="tabular-nums text-muted">{f.count}</span>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>No public questions yet.</Empty>
          )}
        </Panel>
        <Panel title="Unanswered questions">
          {data.unanswered.length ? (
            <ul className="space-y-1.5 text-[13px] text-silver">
              {data.unanswered.map((u) => (
                <li key={u.at + u.question} className="flex justify-between gap-4">
                  <span>{u.question}</span>
                  <span className="shrink-0 text-[11px] text-muted">{u.channel}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No unanswered questions.</Empty>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Retrieval and answer quality">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <dt className="text-muted">Questions (90 days)</dt>
            <dd className="text-right tabular-nums">{data.retrieval.questions}</dd>
            <dt className="text-muted">Answered with evidence</dt>
            <dd className="text-right tabular-nums">{data.retrieval.answered}</dd>
            <dt className="text-muted">Insufficient evidence</dt>
            <dd className="text-right tabular-nums">{data.retrieval.insufficientRate}%</dd>
            <dt className="text-muted">Playground answers approved / rejected</dt>
            <dd className="text-right tabular-nums">
              {data.retrieval.approvedAnswers} / {data.retrieval.rejectedAnswers}
            </dd>
            <dt className="text-muted">Last confidentiality regression run</dt>
            <dd className="text-right">
              {data.lastRegression ? (
                <span className={data.lastRegression.failed ? "text-[#ff9a9d]" : "text-emerald-300"}>
                  {data.lastRegression.passed} passed, {data.lastRegression.failed} failed
                </span>
              ) : (
                "never"
              )}
            </dd>
          </dl>
        </Panel>
        {can("maintenance:run") && (
          <Panel title="Maintenance">
            <div className="flex flex-wrap gap-2">
              <Button busy={busy === "retention"} onClick={() => maintenance("retention")}>
                Apply retention policy
              </Button>
              <Button busy={busy === "reindex"} onClick={() => maintenance("reindex")}>
                Re-index approved documents
              </Button>
              <Button busy={busy === "rebuild-fingerprints"} onClick={() => maintenance("rebuild-fingerprints")}>
                Rebuild output protection
              </Button>
              {!data.embedding.compatible && (
                <Button variant="danger" busy={busy === "rebuild-index"} onClick={() => maintenance("rebuild-index")}>
                  Rebuild index for new embedding model
                </Button>
              )}
            </div>
            {message && <p className="mt-3 text-sm text-silver">{message}</p>}
          </Panel>
        )}
      </div>
    </div>
  );
}
