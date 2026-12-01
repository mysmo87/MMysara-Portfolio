"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdmin } from "./AdminContext";
import { adminFetch, formatDate } from "./api";
import { Badge, Button, Empty, Field, inputClass, Notice, PageTitle, Panel } from "./ui";

interface Entry { id: string; term: string; aliases: string[]; category: string; replacement: string; active: boolean; notes: string; updatedAt: string }
interface Category { id: string; label: string; replacement: string }

const blank = { id: "", term: "", aliases: "", category: "law_enforcement_org", replacement: "", active: true, notes: "" };

export function DictionaryPage() {
  const { can } = useAdmin();
  const writable = can("dictionary:write");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      adminFetch<{ entries: Entry[]; categories: Category[] }>("/api/admin/dictionary")
        .then((d) => {
          setEntries(d.entries);
          setCategories(d.categories);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setError(null);
    const body = { term: form.term, aliases: form.aliases.split(",").map((a) => a.trim()).filter(Boolean), category: form.category, replacement: form.replacement, active: form.active, notes: form.notes };
    try {
      if (form.id) await adminFetch(`/api/admin/dictionary/${form.id}`, { method: "PATCH", json: body });
      else await adminFetch("/api/admin/dictionary", { method: "POST", json: body });
      setForm(blank);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this dictionary entry?")) return;
    await adminFetch(`/api/admin/dictionary/${id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    await load();
  };

  const categoryLabel = (id: string) => (id === "allow" ? "Allowed term (never redact)" : categories.find((c) => c.id === id)?.label ?? id);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Confidential entity dictionary"
        subtitle="Names and terms that must always be generalized, or public terms that must never be redacted. Entries are encrypted at rest, applied to documents processed or reprocessed afterwards, and fingerprinted for output protection."
      />
      {writable && (
        <Panel title={form.id ? "Edit entry" : "Add entry"}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Term">
              <input className={inputClass} value={form.term} onChange={(e) => setForm({ ...form, term: e.target.value })} placeholder="e.g. Northwind Metropolitan Police" />
            </Field>
            <Field label="Aliases (comma separated)">
              <input className={inputClass} value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} placeholder="e.g. NMP, Northwind Police" />
            </Field>
            <Field label="Category">
              <select
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value, replacement: e.target.value === "allow" ? "" : categories.find((c) => c.id === e.target.value)?.replacement ?? "" })}
              >
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                <option value="allow">Allowed term (never redact)</option>
              </select>
            </Field>
            <Field label="Replacement" hint="Leave empty to use the category default.">
              <input className={inputClass} value={form.replacement} disabled={form.category === "allow"} onChange={(e) => setForm({ ...form, replacement: e.target.value })} />
            </Field>
            <Field label="Notes">
              <input className={inputClass} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-silver">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-[#DFC18A]" />
              Active
            </label>
          </div>
          {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
          <div className="mt-4 flex gap-2">
            <Button variant="primary" busy={busy} onClick={save} disabled={form.term.trim().length < 2}>{form.id ? "Save changes" : "Add to dictionary"}</Button>
            {form.id && <Button variant="ghost" onClick={() => setForm(blank)}>Cancel</Button>}
          </div>
        </Panel>
      )}
      <Panel title={`Entries (${entries.length})`}>
        {entries.length === 0 ? (
          <Empty>No dictionary entries yet.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-2 py-2 font-medium">Term and aliases</th>
                  <th className="px-2 py-2 font-medium">Category</th>
                  <th className="px-2 py-2 font-medium">Replacement</th>
                  <th className="px-2 py-2 font-medium">Updated</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-t border-line align-top">
                    <td className="px-2 py-2">
                      <span className="text-ivory">{e.term}</span> {!e.active && <Badge>inactive</Badge>}
                      {e.aliases.length > 0 && <span className="block text-[11px] text-muted">{e.aliases.join(", ")}</span>}
                    </td>
                    <td className="px-2 py-2 text-[13px] text-silver">{categoryLabel(e.category)}</td>
                    <td className="px-2 py-2 text-[13px] text-gold">{e.replacement}</td>
                    <td className="px-2 py-2 text-[12px] text-muted">{formatDate(e.updatedAt)}</td>
                    <td className="px-2 py-2 text-right">
                      {writable && (
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" onClick={() => setForm({ id: e.id, term: e.term, aliases: e.aliases.join(", "), category: e.category, replacement: e.replacement, active: e.active, notes: e.notes })}>Edit</Button>
                          <Button variant="ghost" onClick={() => remove(e.id)}>Delete</Button>
                        </div>
                      )}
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
