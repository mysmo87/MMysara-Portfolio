"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdmin } from "./AdminContext";
import { adminFetch, formatBytes, formatDate } from "./api";
import { Badge, Button, Empty, inputClass, Notice, PageTitle, Panel, StatusBadge } from "./ui";

interface Segment { text: string; detectionId?: string; category?: string; status?: string }
interface Section {
  id: string; ordinal: number; kind: string; sanitizedPath: string; originalPath: string | null; sanitizedText: string;
  originalSegments: Segment[] | null; sanitizedSegments: Segment[]; edited: boolean; decision: "pending" | "approved" | "rejected";
  knowledgeTypes: string[]; solutions: string[]; domains: string[]; axes: string[]; technologies: string[]; evidenceType: string;
  risk: string; reviewNotes: string[]; unresolved: number;
}
interface Detection { id: string; sectionId: string | null; location: string; category: string; categoryLabel: string; detector: string; original: string | null; replacement: string; confidence: number; status: string; group: string }

/** All occurrences of the same text in this document, decided together. */
interface DetectionGroup { key: string; first: Detection; items: Detection[]; open: number }

type DecideFn = (id: string, decision: "accepted" | "rejected", options: { replacement?: string; applyToAll?: boolean; alwaysAllow?: boolean }) => Promise<void>;

const LOCATION_LABEL: Record<string, string> = { section: "body text", heading: "headings", filename: "file name", metadata: "properties", auxiliary: "notes, headers or links" };
const locationLabel = (loc: string) => (loc.startsWith("metadata") ? "properties" : loc.startsWith("auxiliary:header-footer") ? "headers and footers" : LOCATION_LABEL[loc.split(":")[0]] ?? loc);
interface Detail {
  document: {
    id: string; familyId: string; version: number; status: string; statusLabel: string; category: string; publicLabel: string; originalName: string | null;
    mime: string; sizeBytes: number; uploadedBy: string | null; createdAt: string; updatedAt: string; processedAt: string | null; approvedBy: string | null;
    error: string | null; flags: string[]; ocrUsed: boolean; originalsPurged: boolean; metadata: Record<string, string> | null; sanitizedMetadata: Record<string, string>;
    summary: { sections?: number; detections?: number };
  };
  versions: { id: string; version: number; status: string; updatedAt: string }[];
  detections: Detection[];
  sections: Section[];
}

const LIFECYCLE = ["uploaded", "processing", "sanitization_required", "pending_review", "approved", "indexed", "published"];
const TYPES: Record<string, string> = {
  business_challenge: "Business challenge", proposed_solution: "Proposed solution", functional_requirement: "Functional requirement",
  technical_requirement: "Technical requirement", solution_architecture: "Solution architecture", analytical_methodology: "Analytical methodology",
  ai_ml_technique: "AI and ML", data_requirement: "Data requirement", integration_approach: "Integration", implementation_methodology: "Implementation",
  governance_framework: "Governance", business_value: "Business value", operational_consideration: "Operations", technology_component: "Technology",
};
const EVIDENCE: Record<string, string> = {
  proposed_capability: "Proposed capability", established_methodology: "Established methodology", expected_benefit: "Expected benefit", verified_outcome: "Verified outcome",
};

function Highlighted({ segments, side, onSelect }: { segments: Segment[]; side: "original" | "sanitized"; onSelect?: (id: string) => void }) {
  return (
    <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-silver">
      {segments.map((s, i) =>
        s.detectionId ? (
          <mark
            key={i}
            onClick={() => onSelect?.(s.detectionId!)}
            title={`${s.category} (${s.status})`}
            className={`cursor-pointer rounded px-0.5 ${
              side === "original"
                ? s.status === "rejected" ? "bg-silver/15 text-ivory" : s.status === "needs_decision" ? "bg-signal-red/25 text-[#ffc2c4]" : "bg-signal-red/15 text-[#ffb3b5]"
                : s.status === "needs_decision" ? "bg-gold/25 text-gold" : "bg-gold/10 text-gold"
            }`}
          >
            {s.text}
          </mark>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </p>
  );
}

function DetectionRow({ g, editable, canAllow, onDecide }: { g: DetectionGroup; editable: boolean; canAllow: boolean; onDecide: DecideFn }) {
  const d = g.first;
  const [replacement, setReplacement] = useState(d.replacement);
  const [busy, setBusy] = useState(false);
  const statuses = [...new Set(g.items.map((i) => i.status))];
  const status = statuses.length === 1 ? statuses[0] : g.open ? "needs_decision" : "mixed";
  const places = [...new Set(g.items.map((i) => locationLabel(i.location)))];
  const fromDictionary = g.items.some((i) => i.detector === "dictionary");
  const act = async (decision: "accepted" | "rejected", alwaysAllow = false) => {
    setBusy(true);
    await onDecide(d.id, decision, { replacement: decision === "accepted" && replacement !== d.replacement ? replacement : undefined, applyToAll: true, alwaysAllow });
    setBusy(false);
  };
  return (
    <tr id={`det-${g.key}`} className="border-t border-line align-top">
      <td className="px-2 py-2 text-[12px]">
        <span className="text-ivory">{d.categoryLabel}</span>
        <span className="block text-[11px] text-muted">
          {d.detector} · {Math.round(Math.max(...g.items.map((i) => i.confidence)) * 100)}%
        </span>
      </td>
      <td className="px-2 py-2 text-[13px]">
        <span className="text-[#ffb3b5]">{d.original ?? "hidden for your role"}</span>
        <span className="block text-[11px] text-muted">
          {g.items.length > 1 ? `${g.items.length} occurrences` : "1 occurrence"} · {places.join(", ")}
        </span>
      </td>
      <td className="px-2 py-2">
        <input className={`${inputClass} py-1.5 text-[13px]`} value={replacement} disabled={!editable} onChange={(e) => setReplacement(e.target.value)} aria-label="Replacement" />
      </td>
      <td className="px-2 py-2">
        <Badge tone={status === "needs_decision" ? "red" : status === "rejected" ? "neutral" : "gold"}>{status === "rejected" ? "kept" : status.replace("_", " ")}</Badge>
      </td>
      <td className="px-2 py-2 text-right">
        {editable && (
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button busy={busy} onClick={() => act("accepted")}>{g.items.length > 1 ? "Redact all" : "Redact"}</Button>
            <Button variant="ghost" busy={busy} onClick={() => act("rejected")}>{g.items.length > 1 ? "Keep all" : "Keep"}</Button>
            {canAllow && !fromDictionary && d.original && (
              <Button variant="ghost" busy={busy} onClick={() => act("rejected", true)}>
                <span title="Keep this term here and never flag it in future documents">Always allow</span>
              </Button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

function SectionCard({
  s,
  editable,
  canSeeOriginal,
  onChange,
  onSelectDetection,
}: {
  s: Section;
  editable: boolean;
  canSeeOriginal: boolean;
  onChange: (patch: Record<string, unknown>) => Promise<string | null>;
  onSelectDetection?: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(s.sanitizedText);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async (patch: Record<string, unknown>) => {
    setBusy(true);
    setError(await onChange(patch));
    setBusy(false);
  };
  const toggle = (field: "knowledgeTypes", value: string) => {
    const set = new Set(s[field]);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    void save({ [field]: [...set] });
  };
  return (
    <article className={`rounded-2xl border p-4 ${s.risk === "high" ? "border-signal-red/40" : "border-line"} bg-navy/30`}>
      <header className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] text-muted">#{s.ordinal + 1}</span>
        <Badge>{s.kind}</Badge>
        {s.risk !== "none" && <Badge tone={s.risk === "high" ? "red" : "gold"}>{s.risk} risk</Badge>}
        {s.unresolved > 0 && <Badge tone="red">{s.unresolved} to decide</Badge>}
        {s.edited && <Badge tone="blue">edited</Badge>}
        <span className="text-[12px] text-silver">{s.sanitizedPath}</span>
        <span className="ml-auto">
          <Badge tone={s.decision === "approved" ? "green" : s.decision === "rejected" ? "neutral" : "gold"}>{s.decision}</Badge>
        </span>
      </header>
      {s.reviewNotes.length > 0 && (
        <ul className="mt-2 space-y-1 text-[12px] text-[#ffc2c4]">
          {s.reviewNotes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      <div className={`mt-3 grid gap-4 ${canSeeOriginal && s.originalSegments ? "lg:grid-cols-2" : ""}`}>
        {canSeeOriginal && s.originalSegments && (
          <div className="rounded-xl border border-line bg-abyss/40 p-3">
            <p className="meta mb-2">Original (private)</p>
            {s.originalPath && <p className="mb-1 text-[11px] text-muted">{s.originalPath}</p>}
            <Highlighted segments={s.originalSegments} side="original" onSelect={(id) => onSelectDetection?.(id)} />
          </div>
        )}
        <div className="rounded-xl border border-gold/20 bg-abyss/40 p-3">
          <p className="meta mb-2 text-gold/80">Sanitized (candidate for publication)</p>
          {editing ? (
            <textarea className={`${inputClass} min-h-40 font-sans text-[13px]`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Sanitized text" />
          ) : (
            <Highlighted segments={s.sanitizedSegments} side="sanitized" />
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {Object.entries(TYPES).map(([k, v]) => (
          <button
            key={k}
            type="button"
            disabled={!editable}
            onClick={() => toggle("knowledgeTypes", k)}
            className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors disabled:cursor-default ${s.knowledgeTypes.includes(k) ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-muted hover:text-silver"} ${!editable && !s.knowledgeTypes.includes(k) ? "hidden" : ""}`}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
        <span>Solutions: {s.solutions.length ? s.solutions.join(", ") : "none"}</span>
        {s.technologies.length > 0 && <span>· Technologies: {s.technologies.join(", ")}</span>}
        <label className="ml-auto flex items-center gap-2">
          Evidence
          <select className={`${inputClass} w-auto py-1 text-[12px]`} value={s.evidenceType} disabled={!editable} onChange={(e) => void save({ evidenceType: e.target.value })}>
            {Object.entries(EVIDENCE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      {editable && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
          {editing ? (
            <>
              <Button variant="primary" busy={busy} onClick={async () => { await save({ sanitizedText: text }); setEditing(false); }}>Save edit</Button>
              <Button variant="ghost" onClick={() => { setText(s.sanitizedText); setEditing(false); }}>Cancel</Button>
            </>
          ) : (
            <>
              <Button busy={busy} disabled={s.unresolved > 0} onClick={() => save({ decision: "approved" })}>Approve section</Button>
              <Button variant="danger" busy={busy} onClick={() => save({ decision: "rejected" })}>Reject section</Button>
              <Button variant="ghost" onClick={() => setEditing(true)}>Edit sanitized text</Button>
              {s.decision !== "pending" && <Button variant="ghost" onClick={() => save({ decision: "pending" })}>Reset</Button>}
            </>
          )}
        </div>
      )}
    </article>
  );
}

export function ReviewPage() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { can } = useAdmin();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [approveRemaining, setApproveRemaining] = useState(true);
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [showResolved, setShowResolved] = useState(false);

  const load = useCallback(() => adminFetch<Detail>(`/api/admin/documents/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => {
    if (id) load();
  }, [id, load]);
  useEffect(() => {
    if (!data || !["uploaded", "processing", "approved"].includes(data.document.status)) return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [data, load]);

  const editable = Boolean(data && ["sanitization_required", "pending_review"].includes(data.document.status) && can("documents:review"));
  const canSeeOriginal = can("documents:original");

  const action = async (name: string) => {
    if (name === "delete" && !window.confirm("Delete this document, its sections, chunks and embeddings permanently?")) return;
    setBusy(name);
    setMessage(null);
    try {
      if (name === "delete") {
        await adminFetch(`/api/admin/documents/${id}`, { method: "DELETE" });
        router.push("/admin/documents");
        return;
      }
      await adminFetch(`/api/admin/documents/${id}/action`, { method: "POST", json: { action: name, approveRemaining } });
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const decide: DecideFn = async (detId, decision, options) => {
    try {
      await adminFetch(`/api/admin/detections/${detId}`, { method: "PATCH", json: { decision, ...options } });
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const redactRemaining = async () => {
    setBusy("redact");
    try {
      await adminFetch(`/api/admin/documents/${id}/detections`, { method: "POST", json: { action: "redact_remaining" } });
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const patchSection = async (sectionId: string, patch: Record<string, unknown>): Promise<string | null> => {
    try {
      await adminFetch(`/api/admin/sections/${sectionId}`, { method: "PATCH", json: patch });
      await load();
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  };

  const uploadVersion = async (file: File | undefined) => {
    if (!file || !data) return;
    const form = new FormData();
    form.append("files", file);
    form.append("category", data.document.category);
    form.append("replaces", data.document.id);
    setBusy("version");
    try {
      const r = await adminFetch<{ results: { ok: boolean; id?: string; errors: string[] }[] }>("/api/admin/documents", { method: "POST", body: form });
      const result = r.results[0];
      if (result?.ok && result.id) router.push(`/admin/documents/review?id=${result.id}`);
      else setMessage(result?.errors.join(" ") ?? "Upload failed.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const sections = useMemo(
    () => (data?.sections ?? []).filter((s) => !attentionOnly || s.risk !== "none" || s.unresolved > 0 || s.decision === "pending"),
    [data, attentionOnly],
  );

  if (!id) return <Notice tone="error">No document selected.</Notice>;
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!data) return <p className="text-sm text-muted">Loading document</p>;
  const doc = data.document;
  const open = data.detections.filter((d) => d.status === "needs_decision");
  const groupMap = new Map<string, DetectionGroup>();
  for (const d of data.detections) {
    const g = groupMap.get(d.group) ?? { key: d.group, first: d, items: [], open: 0 };
    g.items.push(d);
    if (d.status === "needs_decision") g.open++;
    groupMap.set(d.group, g);
  }
  const groups = [...groupMap.values()].sort((a, b) => b.open - a.open || b.items.length - a.items.length);
  const openGroups = groups.filter((g) => g.open > 0);
  const listed = showResolved ? groups : openGroups;
  const groupOf = new Map(data.detections.map((d) => [d.id, d.group]));
  const selectDetection = (detId: string) => {
    if (!showResolved) setShowResolved(true);
    setTimeout(() => document.getElementById(`det-${groupOf.get(detId)}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };
  const step = LIFECYCLE.indexOf(doc.status);
  const counts = { approved: data.sections.filter((s) => s.decision === "approved").length, rejected: data.sections.filter((s) => s.decision === "rejected").length };

  return (
    <div className="space-y-6">
      <Link href="/admin/documents" className="text-[13px] text-muted hover:text-silver">Back to documents</Link>
      <PageTitle
        title={doc.originalName ?? doc.publicLabel}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={doc.status} />
            <Badge>v{doc.version}</Badge>
            <span>Public label: {doc.publicLabel}</span>
            <span>· {formatBytes(doc.sizeBytes)}</span>
            {doc.uploadedBy && <span>· uploaded by {doc.uploadedBy}</span>}
            <span>· updated {formatDate(doc.updatedAt)}</span>
          </span>
        }
      />

      <ol className="flex flex-wrap gap-1.5" aria-label="Lifecycle">
        {LIFECYCLE.map((s, i) => (
          <li key={s} className={`rounded-full border px-3 py-1 text-[11px] ${i === step ? "border-gold bg-gold/10 text-gold" : i < step ? "border-emerald-400/30 text-emerald-300" : "border-line text-muted"}`}>
            {s.replace("_", " ")}
          </li>
        ))}
        {["archived", "rejected", "failed"].includes(doc.status) && <li className="rounded-full border border-signal-red/40 px-3 py-1 text-[11px] text-[#ff9a9d]">{doc.statusLabel}</li>}
      </ol>

      {doc.error && <Notice tone="error">{doc.error}</Notice>}
      {doc.flags.map((f) => <Notice key={f} tone="warn">{f}</Notice>)}
      {message && <Notice tone="error">{message}</Notice>}

      <Panel title="Actions">
        <div className="flex flex-wrap items-center gap-2">
          {doc.status === "sanitization_required" && (
            <span className="text-sm text-[#ffb3b5]">
              Decide {openGroups.length} term(s) ({open.length} occurrence{open.length === 1 ? "" : "s"}) before review can complete.
            </span>
          )}
          {doc.status === "pending_review" && can("documents:approve") && (
            <>
              <label className="mr-2 flex items-center gap-2 text-[13px] text-silver">
                <input type="checkbox" checked={approveRemaining} onChange={(e) => setApproveRemaining(e.target.checked)} className="accent-[#DFC18A]" />
                Approve all remaining pending sections
              </label>
              <Button variant="primary" busy={busy === "approve"} onClick={() => action("approve")}>Approve document</Button>
              <Button variant="danger" busy={busy === "reject"} onClick={() => action("reject")}>Reject document</Button>
            </>
          )}
          {doc.status === "approved" && <span className="text-sm text-silver">Approved. Chunking and embedding are running.</span>}
          {doc.status === "indexed" && can("documents:publish") && <Button variant="primary" busy={busy === "publish"} onClick={() => action("publish")}>Publish to AI Advisor</Button>}
          {["indexed", "published"].includes(doc.status) && can("documents:publish") && <Button busy={busy === "archive"} onClick={() => action("archive")}>{doc.status === "published" ? "Unpublish and archive" : "Archive"}</Button>}
          {["approved", "indexed", "published"].includes(doc.status) && can("documents:approve") && <Button busy={busy === "index"} onClick={() => action("index")}>Re-index</Button>}
          {["approved", "indexed", "published", "archived", "rejected"].includes(doc.status) && can("documents:review") && <Button busy={busy === "reopen"} onClick={() => action("reopen")}>Reopen review</Button>}
          {!["uploaded", "processing"].includes(doc.status) && can("documents:review") && !doc.originalsPurged && <Button busy={busy === "reprocess"} onClick={() => action("reprocess")}>Reprocess</Button>}
          {can("documents:upload") && (
            <label className="inline-flex cursor-pointer items-center rounded-lg border border-line px-3.5 py-2 text-[13px] text-ivory hover:border-gold/50">
              {busy === "version" ? "Uploading" : "Upload new version"}
              <input type="file" className="hidden" accept=".pdf,.docx,.pptx,.xlsx,.txt,.md" onChange={(e) => uploadVersion(e.target.files?.[0])} />
            </label>
          )}
          {can("documents:delete") && <Button variant="danger" busy={busy === "delete"} onClick={() => action("delete")}>Delete</Button>}
        </div>
        <p className="mt-3 text-xs text-muted">
          {counts.approved} section(s) approved, {counts.rejected} rejected of {data.sections.length}. Only approved sections are chunked, embedded and indexed, and only published documents reach the public advisor.
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Document metadata">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-xs text-muted">
                <th className="py-1 text-left font-medium">Field</th>
                {canSeeOriginal && <th className="py-1 text-left font-medium">Original</th>}
                <th className="py-1 text-left font-medium">Sanitized</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys({ ...(doc.metadata ?? {}), ...doc.sanitizedMetadata }).map((k) => (
                <tr key={k} className="border-t border-line align-top">
                  <td className="py-1.5 pr-3 text-muted">{k}</td>
                  {canSeeOriginal && <td className="py-1.5 pr-3 text-[#ffb3b5]">{doc.metadata?.[k]}</td>}
                  <td className="py-1.5 text-silver">{doc.sanitizedMetadata[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!Object.keys(doc.sanitizedMetadata).length && <Empty>No embedded metadata.</Empty>}
        </Panel>
        <Panel title="Versions">
          <ul className="space-y-2 text-[13px]">
            {data.versions.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3">
                <Link href={`/admin/documents/review?id=${v.id}`} className={v.id === doc.id ? "text-gold" : "text-silver hover:text-ivory"}>Version {v.version}</Link>
                <span className="flex items-center gap-2"><StatusBadge status={v.status} /><span className="text-[11px] text-muted">{formatDate(v.updatedAt)}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        title={`Sensitive entity detections (${openGroups.length} term${openGroups.length === 1 ? "" : "s"} to decide · ${groups.length} terms, ${data.detections.length} occurrences in total)`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {editable && open.length > 0 && (
              <Button busy={busy === "redact"} onClick={redactRemaining}>
                <span title="Accept the suggested replacement for every term still awaiting a decision">Redact all remaining ({openGroups.length})</span>
              </Button>
            )}
            <label className="flex items-center gap-2 text-[12px] text-silver"><input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} className="accent-[#DFC18A]" />Show decided terms</label>
          </div>
        }
      >
        <p className="mb-3 text-[12px] text-muted">
          Each row is one term; a decision applies to every occurrence in this document. Undecided terms are already redacted in the sanitized text.
          {can("dictionary:write") ? " Always allow keeps the term here and stops it being flagged in future documents." : ""}
        </p>
        {listed.length === 0 ? (
          <Empty>{data.detections.length ? "All detections are resolved." : "No sensitive entities were detected."}</Empty>
        ) : (
          <div className="max-h-[480px] overflow-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-2 py-1.5 font-medium">Category</th>
                  <th className="px-2 py-1.5 font-medium">Original</th>
                  <th className="px-2 py-1.5 font-medium">Replacement</th>
                  <th className="px-2 py-1.5 font-medium">Status</th>
                  <th className="px-2 py-1.5" />
                </tr>
              </thead>
              <tbody>
                {listed.map((g) => (
                  <DetectionRow key={g.key + g.items.map((i) => i.status + i.replacement).join("")} g={g} editable={editable} canAllow={can("dictionary:write")} onDecide={decide} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel
        title={`Knowledge sections (${data.sections.length})`}
        actions={<label className="flex items-center gap-2 text-[12px] text-silver"><input type="checkbox" checked={attentionOnly} onChange={(e) => setAttentionOnly(e.target.checked)} className="accent-[#DFC18A]" />Only sections needing attention</label>}
      >
        <div className="space-y-4">
          {sections.map((s) => (
            <SectionCard key={s.id + s.sanitizedText.length + s.decision} s={s} editable={editable} canSeeOriginal={canSeeOriginal} onChange={(patch) => patchSection(s.id, patch)} onSelectDetection={selectDetection} />
          ))}
          {sections.length === 0 && <Empty>No sections to show.</Empty>}
        </div>
      </Panel>
    </div>
  );
}
