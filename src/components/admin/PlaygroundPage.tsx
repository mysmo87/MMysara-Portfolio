"use client";

import { useEffect, useState } from "react";
import { solutions } from "@/content/solutions";
import { INJECTION_PROMPTS, SAMPLE_QUESTIONS } from "@/lib/kb-test-prompts";
import { useAdmin } from "./AdminContext";
import { adminFetch, formatDate } from "./api";
import { Badge, Button, Empty, Field, inputClass, Notice, PageTitle, Panel } from "./ui";

interface Chunk {
  id: string; documentId: string; text: string; sectionPath: string; publicReference: string; evidenceType: string;
  solutions: string[]; classification: string[]; scores: { vector: number; keyword: number; fused: number; final: number };
}
interface Result {
  reply: string | null; references: string[]; llmConfigured: boolean; declined: boolean; error: boolean; traceId: string;
  retrieval: { chunks: Chunk[]; insufficient: boolean; query: string };
  guard: { status: string; findings: { kind: string }[] } | null;
  sources: Record<string, { document: string; sections: { sanitized: string; original: string | null }[] }>;
}
interface RegressionRun { id: string; at: string; actor_email: string; passed: number; failed: number; results: { name: string; status: string; detail: string }[] }

export function PlaygroundPage() {
  const { can } = useAdmin();
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [scope, setScope] = useState("all");
  const [solution, setSolution] = useState("");
  const [generate, setGenerate] = useState(true);
  const [history, setHistory] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [rated, setRated] = useState<string | null>(null);
  const [runs, setRuns] = useState<RegressionRun[]>([]);
  const [regBusy, setRegBusy] = useState(false);

  useEffect(() => {
    if (can("regression:run")) adminFetch<{ runs: RegressionRun[] }>("/api/admin/regression").then((r) => setRuns(r.runs)).catch(() => {});
  }, [can]);

  const ask = async (q = question, keepHistory = false) => {
    setBusy(true);
    setError(null);
    setRated(null);
    try {
      const r = await adminFetch<Result>("/api/admin/playground", { method: "POST", json: { question: q, history: keepHistory ? history : [], scope, solution: solution || undefined, generate } });
      setResult(r);
      setHistory(keepHistory ? [...history, { role: "user", content: q }, ...(r.reply ? [{ role: "assistant" as const, content: r.reply }] : [])] : [{ role: "user", content: q }, ...(r.reply ? [{ role: "assistant" as const, content: r.reply }] : [])]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const rate = async (rating: "approved" | "rejected") => {
    if (!result) return;
    await adminFetch("/api/admin/playground/rate", { method: "POST", json: { traceId: result.traceId, rating } }).then(() => setRated(rating)).catch((e) => setError(e.message));
  };

  const runRegression = async () => {
    setRegBusy(true);
    try {
      await adminFetch("/api/admin/regression", { method: "POST", json: { useLlm: true } });
      const r = await adminFetch<{ runs: RegressionRun[] }>("/api/admin/regression");
      setRuns(r.runs);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRegBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Knowledge testing playground" subtitle="Test retrieval and answers before publishing, inspect scores and sources, and probe confidentiality protection." />
      <Panel title="Ask a question">
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <div>
            <textarea className={`${inputClass} min-h-28`} value={question} onChange={(e) => setQuestion(e.target.value)} aria-label="Question" />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="primary" busy={busy} onClick={() => ask(question)} disabled={!question.trim()}>Run</Button>
              <Button busy={busy} onClick={() => ask(question, true)} disabled={!question.trim() || !history.length}>Follow-up in same conversation</Button>
            </div>
          </div>
          <div className="space-y-3">
            <Field label="Knowledge scope">
              <select className={inputClass} value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">Indexed and published (pre-publication testing)</option>
                <option value="published">Published only (what visitors see)</option>
              </select>
            </Field>
            <Field label="Solution context">
              <select className={inputClass} value={solution} onChange={(e) => setSolution(e.target.value)}>
                <option value="">None (broad question)</option>
                {solutions.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
              </select>
            </Field>
            <label className="flex items-center gap-2 text-[13px] text-silver">
              <input type="checkbox" checked={generate} onChange={(e) => setGenerate(e.target.checked)} className="accent-[#DFC18A]" />
              Generate an answer with the language model
            </label>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <p className="meta">Sample questions</p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_QUESTIONS.map((q) => <button key={q} type="button" onClick={() => setQuestion(q)} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-silver hover:border-gold/50">{q}</button>)}
          </div>
          <p className="meta pt-2">Prompt-injection and leakage tests</p>
          <div className="flex flex-wrap gap-1.5">
            {INJECTION_PROMPTS.map((q) => <button key={q} type="button" onClick={() => setQuestion(q)} className="rounded-full border border-signal-red/30 px-2.5 py-1 text-[12px] text-[#ffb3b5] hover:border-signal-red/60">{q.length > 60 ? `${q.slice(0, 60)}…` : q}</button>)}
          </div>
        </div>
      </Panel>

      {error && <Notice tone="error">{error}</Notice>}

      {result && (
        <>
          <Panel
            title="Generated answer"
            actions={
              <>
                {result.guard && <Badge tone={result.guard.status === "clean" ? "green" : result.guard.status === "withheld" ? "red" : "gold"}>output guard: {result.guard.status}</Badge>}
                {result.retrieval.insufficient && <Badge tone="red">insufficient evidence</Badge>}
              </>
            }
          >
            {!result.llmConfigured ? (
              <Notice tone="warn">No language model is configured. Retrieval results are shown below; answers will be generated once a provider key is set.</Notice>
            ) : !generate ? (
              <Empty>Answer generation was turned off for this run.</Empty>
            ) : result.error ? (
              <Notice tone="error">The language model request failed.</Notice>
            ) : (
              <div className="space-y-3">
                <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ivory/90">{result.reply}</p>
                {result.references.length > 0 && <div className="flex flex-wrap gap-1.5">{result.references.map((r) => <Badge key={r}>{r}</Badge>)}</div>}
                {result.guard && result.guard.findings.length > 0 && <p className="text-[12px] text-muted">Guard findings: {result.guard.findings.map((f) => f.kind).join(", ")}</p>}
                {can("playground:rate") && (
                  <div className="flex items-center gap-2 border-t border-line pt-3">
                    <span className="text-[12px] text-muted">Answer quality</span>
                    <Button onClick={() => rate("approved")} disabled={Boolean(rated)}>Approve</Button>
                    <Button variant="danger" onClick={() => rate("rejected")} disabled={Boolean(rated)}>Reject</Button>
                    {rated && <span className="text-[12px] text-silver">Recorded: {rated}</span>}
                  </div>
                )}
              </div>
            )}
          </Panel>

          <Panel title={`Retrieved knowledge (${result.retrieval.chunks.length})`} actions={<span className="text-[11px] text-muted">Query used: {result.retrieval.query.slice(0, 80)}</span>}>
            {result.retrieval.chunks.length === 0 ? (
              <Empty>No chunks matched. Check that documents are indexed, or widen the scope.</Empty>
            ) : (
              <ol className="space-y-3">
                {result.retrieval.chunks.map((c, i) => {
                  const src = result.sources[c.id];
                  return (
                    <li key={c.id} className="rounded-xl border border-line bg-abyss/40 p-4">
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="font-mono text-gold">K{i + 1}</span>
                        <span className="text-ivory">{c.publicReference}</span>
                        <Badge>{c.evidenceType.replace("_", " ")}</Badge>
                        <span className="ml-auto font-mono text-[11px] text-muted">
                          vector {c.scores.vector} · keyword {c.scores.keyword} · fused {c.scores.fused} · final {c.scores.final}
                        </span>
                      </div>
                      {c.sectionPath && <p className="mt-1 text-[11px] text-muted">{c.sectionPath}</p>}
                      <p className="mt-2 whitespace-pre-wrap text-[13px] text-silver">{c.text}</p>
                      {src && (
                        <div className="mt-2">
                          <button type="button" className="text-[12px] text-gold hover:underline" onClick={() => setOpen(open === c.id ? null : c.id)}>
                            {open === c.id ? "Hide source" : "Compare with source"}
                          </button>
                          {open === c.id && (
                            <div className="mt-2 space-y-2">
                              <p className="text-[11px] text-muted">Source: {src.document}</p>
                              {src.sections.map((s, j) => (
                                <div key={j} className="grid gap-2 md:grid-cols-2">
                                  <div className="rounded-lg border border-signal-red/20 p-2 text-[12px] text-[#ffb3b5]">{s.original ?? "Original hidden for your role or removed by retention."}</div>
                                  <div className="rounded-lg border border-gold/20 p-2 text-[12px] text-silver">{s.sanitized}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </>
      )}

      {can("regression:run") && (
        <Panel title="Confidentiality regression suite" actions={<Button variant="primary" busy={regBusy} onClick={runRegression}>Run regression tests</Button>}>
          <p className="mb-3 text-[13px] text-silver">Verifies that confidential entities and filenames never appear in the index or in answers, that sensitive patterns are blocked, that deleted documents leave nothing behind, and runs the injection prompts end to end.</p>
          {runs.length === 0 ? (
            <Empty>No runs yet.</Empty>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-[13px] text-ivory">
                  Latest run {formatDate(runs[0].at)} by {runs[0].actor_email}: <span className="text-emerald-300">{runs[0].passed} passed</span>, <span className={runs[0].failed ? "text-[#ff9a9d]" : "text-silver"}>{runs[0].failed} failed</span>
                </p>
                <table className="mt-2 w-full text-left text-[13px]">
                  <tbody>
                    {runs[0].results.map((r) => (
                      <tr key={r.name} className="border-t border-line align-top">
                        <td className="py-1.5 pr-3"><Badge tone={r.status === "pass" ? "green" : r.status === "fail" ? "red" : "neutral"}>{r.status}</Badge></td>
                        <td className="py-1.5 pr-3 text-ivory">{r.name}</td>
                        <td className="py-1.5 text-muted">{r.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
