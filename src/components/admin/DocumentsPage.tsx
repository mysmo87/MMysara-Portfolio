"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "./AdminContext";
import { adminFetch, formatBytes, formatDate } from "./api";
import { Badge, Button, Empty, Field, inputClass, Notice, PageTitle, Panel, StatusBadge, STATUS_LABEL } from "./ui";

interface Doc {
  id: string;
  familyId: string;
  version: number;
  status: string;
  category: string;
  publicLabel: string;
  originalName: string | null;
  sizeBytes: number;
  updatedAt: string;
  error: string | null;
  summary: { sections?: number; detections?: number };
}

interface UploadResult {
  filename: string;
  ok: boolean;
  errors: string[];
  warnings: string[];
}

const CATEGORIES = {
  proposal: "Proposal",
  technical_submission: "Technical submission",
  solution_architecture: "Solution architecture",
  implementation_methodology: "Implementation methodology",
  advisory: "Advisory document",
  other: "Other",
};

const ACCEPT = ".pdf,.docx,.pptx,.xlsx,.txt,.md";

export function DocumentsPage() {
  const { can } = useAdmin();
  const [docs, setDocs] = useState<Doc[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [category, setCategory] = useState("proposal");
  const [replaces, setReplaces] = useState("");
  const [results, setResults] = useState<UploadResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => adminFetch<{ documents: Doc[] }>("/api/admin/documents").then((d) => setDocs(d.documents)).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!docs.some((d) => d.status === "uploaded" || d.status === "processing")) return;
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [docs, load]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)].slice(0, 20));
    setResults([]);
  };

  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      form.append("category", category);
      if (replaces && files.length === 1) form.append("replaces", replaces);
      const r = await adminFetch<{ results: UploadResult[] }>("/api/admin/documents", { method: "POST", body: form });
      setResults(r.results);
      setFiles([]);
      setReplaces("");
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const visible = docs.filter((d) => filter === "all" || d.status === filter);
  const latestPerFamily = docs.filter((d) => !docs.some((o) => o.familyId === d.familyId && o.version > d.version));

  return (
    <div className="space-y-6">
      <PageTitle title="Documents" subtitle="Upload authorized proposals, technical submissions and methodologies. Originals are encrypted and never reach the public advisor." />
      {can("documents:upload") && (
        <Panel title="Upload">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${dragging ? "border-gold bg-gold/[0.06]" : "border-line hover:border-gold/50"}`}
          >
            <p className="text-sm text-ivory">Drag and drop files here, or click to browse</p>
            <p className="mt-1 text-xs text-muted">PDF (including scanned), DOCX, PPTX, XLSX, TXT, Markdown. Up to 20 files per upload.</p>
            <input ref={inputRef} type="file" multiple accept={ACCEPT} className="hidden" data-testid="file-input" onChange={(e) => addFiles(e.target.files)} />
          </div>
          {files.length > 0 && (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
              {files.map((f, i) => (
                <li key={f.name + i} className="flex items-center justify-between px-4 py-2 text-[13px]">
                  <span className="truncate text-ivory">{f.name}</span>
                  <span className="flex items-center gap-3 text-muted">
                    {formatBytes(f.size)}
                    <button type="button" className="hover:text-ivory" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.4fr_auto] md:items-end">
            <Field label="Document category">
              <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="New version of (optional, single file)">
              <select className={inputClass} value={replaces} onChange={(e) => setReplaces(e.target.value)} disabled={files.length > 1}>
                <option value="">Not a new version</option>
                {latestPerFamily.map((d) => (
                  <option key={d.id} value={d.id}>
                    {(d.originalName ?? d.publicLabel) + ` (v${d.version})`}
                  </option>
                ))}
              </select>
            </Field>
            <Button variant="primary" onClick={upload} busy={busy} disabled={!files.length}>
              Upload {files.length ? `${files.length} file${files.length > 1 ? "s" : ""}` : ""}
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted">Only upload documents you have the legal right and authorization to use. Anonymization alone does not make confidential material suitable for public use.</p>
          {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
          {results.length > 0 && (
            <ul className="mt-4 space-y-2">
              {results.map((r) => (
                <li key={r.filename}>
                  <Notice tone={r.ok ? "success" : "error"}>
                    <strong>{r.filename}</strong>: {r.ok ? "uploaded and queued for processing." : r.errors.join(" ")}
                    {r.warnings.length > 0 && <span className="block text-xs">{r.warnings.join(" ")}</span>}
                  </Notice>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      <Panel
        title={`Library (${docs.length})`}
        actions={
          <select className={`${inputClass} w-auto py-1.5 text-xs`} value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        }
      >
        {visible.length === 0 ? (
          <Empty>No documents yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-2 py-2 font-medium">Document</th>
                  <th className="px-2 py-2 font-medium">Status</th>
                  <th className="px-2 py-2 font-medium">Version</th>
                  <th className="px-2 py-2 font-medium">Sections</th>
                  <th className="px-2 py-2 font-medium">Detections</th>
                  <th className="px-2 py-2 font-medium">Updated</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {visible.map((d) => (
                  <tr key={d.id} className="border-t border-line align-top">
                    <td className="px-2 py-2.5">
                      <p className="text-[13px] text-ivory">{d.originalName ?? d.publicLabel}</p>
                      <p className="text-[11px] text-muted">
                        {d.publicLabel} · {CATEGORIES[d.category as keyof typeof CATEGORIES] ?? d.category} · {formatBytes(d.sizeBytes)}
                      </p>
                      {d.error && <p className="mt-1 text-[11px] text-[#ff9a9d]">{d.error}</p>}
                    </td>
                    <td className="px-2 py-2.5">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge>v{d.version}</Badge>
                    </td>
                    <td className="px-2 py-2.5 tabular-nums text-silver">{d.summary.sections ?? "-"}</td>
                    <td className="px-2 py-2.5 tabular-nums text-silver">{d.summary.detections ?? "-"}</td>
                    <td className="px-2 py-2.5 text-[12px] text-muted">{formatDate(d.updatedAt)}</td>
                    <td className="px-2 py-2.5 text-right">
                      <Link href={`/admin/documents/review?id=${d.id}`} className="text-[13px] text-gold hover:underline">
                        Review
                      </Link>
                    </td>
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
