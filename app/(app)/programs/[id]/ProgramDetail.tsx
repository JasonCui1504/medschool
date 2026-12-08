"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { label, PROGRAM_STATUSES, PROGRAM_TYPES } from "@/lib/lists";
import { niceDate, relDays } from "@/lib/time";
import type { ChecklistItem, Deadline, Program } from "@/lib/types";
import { openCapture } from "../../../components/AppConfig";
import Bar from "../../../components/Bar";
import { api, btnCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, panelCls, quietBtnCls } from "../../../ui";

export default function ProgramDetail({ program, items, deadlines, today }: { program: Program; items: ChecklistItem[]; deadlines: Deadline[]; today: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(program.notes);
  const [notesSaved, setNotesSaved] = useState(true);

  async function patch(b: Record<string, unknown>) {
    await api(`programs/${program.id}`, "PATCH", b);
    router.refresh();
  }
  async function destroy() {
    if (!confirm(`Delete “${program.name}” and its checklist for good? Archive keeps it instead.`)) return;
    await api(`programs/${program.id}`, "DELETE");
    router.push("/programs");
    router.refresh();
  }
  const done = items.filter((i) => i.done_at).length;

  return (
    <div className="space-y-6">
      {editing ? (
        <ProgramForm program={program} onDone={() => setEditing(false)} />
      ) : (
        <section className={panelCls}>
          <div className="flex flex-wrap items-center gap-3">
            <select value={program.status} onChange={(e) => patch({ status: e.target.value })} className={`${inputCls} py-1`} aria-label="Status">
              {PROGRAM_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <span className="text-sm text-subtle">{[label(PROGRAM_TYPES, program.type), program.organization, program.term, `priority ${program.priority}`].filter(Boolean).join(" · ")}</span>
            <button className={`${ghostCls} ml-auto`} onClick={() => setEditing(true)}>
              Edit details
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {program.fee !== null && <span className="text-subtle">Fee ${program.fee}</span>}
            {program.decision_date && <span className="text-subtle">Decision expected {niceDate(program.decision_date)}</span>}
            {program.url && (
              <a href={program.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                Website ↗
              </a>
            )}
            {program.portal_url && (
              <a href={program.portal_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                Portal ↗
              </a>
            )}
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center gap-3">
          <h2 className={labelCls}>Checklist</h2>
          {items.length > 0 && (
            <div className="flex w-40 items-center gap-2">
              <Bar value={done / items.length} />
              <span className="text-[11px] text-faint">
                {done}/{items.length}
              </span>
            </div>
          )}
        </div>
        <Checklist programId={program.id} items={items} today={today} />
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className={labelCls}>Deadlines</h2>
          <button className={ghostCls} onClick={() => openCapture("deadline", { program_id: program.id })}>
            + Add deadline
          </button>
        </div>
        {deadlines.length === 0 ? (
          <p className="text-sm text-faint">No separate deadlines. Due dates on checklist steps also show on the Timeline.</p>
        ) : (
          <ul className="space-y-1">
            {deadlines.map((d) => (
              <li key={d.id} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={!!d.done_at}
                  onChange={async (e) => {
                    await api(`deadlines/${d.id}`, "PATCH", { done: e.target.checked });
                    router.refresh();
                  }}
                  className="accent-[var(--accent)]"
                />
                <span className={d.done_at ? "text-faint line-through" : "text-prose"}>{d.title}</span>
                <span className={`ml-auto text-xs ${!d.done_at && d.date < today ? "text-danger" : "text-faint"}`}>
                  {niceDate(d.date)} · {relDays(d.date, today)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={`${labelCls} mb-2`}>Notes</h2>
        <textarea
          rows={5}
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setNotesSaved(false);
          }}
          onBlur={async () => {
            if (notesSaved) return;
            await api(`programs/${program.id}`, "PATCH", { notes });
            setNotesSaved(true);
          }}
          placeholder="Requirements, contacts, portal username (never passwords)…"
          className={`${inputCls} w-full`}
        />
        <p className="text-[11px] text-faint">{notesSaved ? "Saved" : "Saves when you click away"}</p>
      </section>

      <div className="flex gap-4 border-t border-line pt-4">
        <button className={ghostCls} onClick={() => patch({ archived: !program.archived_at })}>
          {program.archived_at ? "Unarchive" : "Archive"}
        </button>
        <button className={dangerCls} onClick={destroy}>
          Delete for good
        </button>
      </div>
    </div>
  );
}

function ProgramForm({ program, onDone }: { program: Program; onDone: () => void }) {
  const router = useRouter();
  const [d, setD] = useState(program);
  const [error, setError] = useState("");
  const set = <K extends keyof Program>(k: K, v: Program[K]) => setD((x) => ({ ...x, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api(`programs/${program.id}`, "PATCH", d);
      router.refresh();
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  const f = (lbl: string, el: React.ReactNode, cls = "") => (
    <label className={`flex flex-col gap-1 ${cls}`}>
      <span className={labelCls}>{lbl}</span>
      {el}
    </label>
  );
  const inp = `${inputCls} w-full`;
  return (
    <form onSubmit={save} className={`${panelCls} grid gap-4 sm:grid-cols-3`}>
      {f("Name", <input required value={d.name} onChange={(e) => set("name", e.target.value)} className={inp} />, "sm:col-span-2")}
      {f(
        "Type",
        <select value={d.type} onChange={(e) => set("type", e.target.value)} className={inp}>
          {PROGRAM_TYPES.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>
      )}
      {f("Organization", <input value={d.organization} onChange={(e) => set("organization", e.target.value)} className={inp} />)}
      {f("Term", <input value={d.term} onChange={(e) => set("term", e.target.value)} placeholder="Fall 2027" className={inp} />)}
      {f(
        "Priority",
        <select value={d.priority} onChange={(e) => set("priority", Number(e.target.value))} className={inp}>
          <option value={1}>1 (high)</option>
          <option value={2}>2</option>
          <option value={3}>3 (low)</option>
        </select>
      )}
      {f("Website", <input value={d.url} onChange={(e) => set("url", e.target.value)} placeholder="https://" className={inp} />)}
      {f("Portal", <input value={d.portal_url} onChange={(e) => set("portal_url", e.target.value)} placeholder="https://" className={inp} />)}
      {f("Fee ($)", <input type="number" min="0" step="1" value={d.fee ?? ""} onChange={(e) => set("fee", e.target.value === "" ? null : Number(e.target.value))} className={inp} />)}
      {f("Decision expected", <input type="date" value={d.decision_date ?? ""} onChange={(e) => set("decision_date", e.target.value || null)} className={inp} />)}
      {error && <p className="text-sm text-danger sm:col-span-3">{error}</p>}
      <div className="flex gap-2 sm:col-span-3">
        <button className={btnCls}>Save</button>
        <button type="button" className={quietBtnCls} onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Checklist({ programId, items, today }: { programId: number; items: ChecklistItem[]; today: string }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [due, setDue] = useState("");
  const [editing, setEditing] = useState<ChecklistItem | null>(null);
  const [error, setError] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("checklist", "POST", { parent_id: programId, label, due_date: due || null });
      setLabel("");
      setDue("");
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  async function patch(id: number, b: Record<string, unknown>) {
    await api(`checklist/${id}`, "PATCH", b);
    router.refresh();
  }
  async function move(i: number, d: number) {
    const ids = items.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await api("checklist", "PUT", { ids });
    router.refresh();
  }

  return (
    <div className="rounded-lg border border-line">
      {items.map((it, i) =>
        editing?.id === it.id ? (
          <div key={it.id} className="flex flex-wrap items-center gap-2 border-b border-line bg-lift px-3 py-2">
            <input value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} className={`${inputCls} min-w-48 flex-1`} />
            <input type="date" value={editing.due_date ?? ""} onChange={(e) => setEditing({ ...editing, due_date: e.target.value || null })} className={inputCls} />
            <input value={editing.link} onChange={(e) => setEditing({ ...editing, link: e.target.value })} placeholder="Link (Drive doc…)" className={`${inputCls} w-48`} />
            <button
              className={`${ghostCls} text-accent`}
              onClick={async () => {
                await patch(it.id, { label: editing.label, due_date: editing.due_date, link: editing.link });
                setEditing(null);
              }}
            >
              Save
            </button>
            <button className={ghostCls} onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button
              className={dangerCls}
              onClick={async () => {
                await api(`checklist/${it.id}`, "DELETE");
                setEditing(null);
                router.refresh();
              }}
            >
              Delete
            </button>
          </div>
        ) : (
          <div key={it.id} className="group flex items-center gap-3 border-b border-line px-3 py-2 text-sm">
            <input type="checkbox" checked={!!it.done_at} onChange={(e) => patch(it.id, { done: e.target.checked })} className="accent-[var(--accent)]" aria-label={`Done: ${it.label}`} />
            <button className={`min-w-0 flex-1 truncate text-left ${it.done_at ? "text-faint line-through" : "text-prose"}`} onClick={() => setEditing(it)}>
              {it.label}
            </button>
            {it.link && (
              <a href={it.link} target="_blank" rel="noreferrer" className="text-xs text-accent">
                link ↗
              </a>
            )}
            {it.due_date && (
              <span className={`whitespace-nowrap text-xs ${!it.done_at && it.due_date < today ? "text-danger" : "text-faint"}`}>
                {niceDate(it.due_date, { month: "short", day: "numeric" })} · {relDays(it.due_date, today)}
              </span>
            )}
            <span className="flex flex-col text-[10px] leading-none text-faint opacity-60 group-hover:opacity-100">
              <button onClick={() => move(i, -1)} aria-label="Move up" className="hover:text-prose">
                ▲
              </button>
              <button onClick={() => move(i, 1)} aria-label="Move down" className="hover:text-prose">
                ▼
              </button>
            </span>
          </div>
        )
      )}
      <form onSubmit={add} className="flex flex-wrap items-center gap-2 px-3 py-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="+ Add a step (Transcript sent, Pay fee…)" className={`${inputCls} min-w-48 flex-1 border-transparent bg-transparent`} />
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} aria-label="Due date" />
        <button className={quietBtnCls} disabled={!label.trim()}>
          Add
        </button>
      </form>
      {error && <p className="px-3 pb-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
