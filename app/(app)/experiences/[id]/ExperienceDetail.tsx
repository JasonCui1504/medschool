"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EXPERIENCE_STATUSES, label, NOTE_KINDS, PATIENT_CONTACT } from "@/lib/lists";
import { fmtHours, niceDate, shortDate } from "@/lib/time";
import type { Experience, HourLog, Note } from "@/lib/types";
import { openCapture, useApp } from "../../../components/AppConfig";
import Modal from "../../../components/Modal";
import { api, badgeCls, btnCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, panelCls, quietBtnCls } from "../../../ui";
import ExperienceForm from "../ExperienceForm";

export default function ExperienceDetail({ exp, logs, notes, today }: { exp: Experience; logs: HourLog[]; notes: Note[]; today: string }) {
  const router = useRouter();
  const { categories, features } = useApp();
  const [editing, setEditing] = useState(false);
  const [backfill, setBackfill] = useState(false);
  const cat = categories.find((c) => c.key === exp.category);

  if (editing) return <ExperienceForm initial={exp} onDone={() => setEditing(false)} />;

  async function archive(on: boolean) {
    await api(`experiences/${exp.id}`, "PATCH", { archived: on });
    router.refresh();
  }
  async function destroy() {
    if (!confirm(`Delete “${exp.title}” and all ${logs.length} hour entries for good? Archive keeps them instead.`)) return;
    await api(`experiences/${exp.id}`, "DELETE");
    router.push("/experiences");
    router.refresh();
  }

  const facts: [string, string][] = (
    [
      ["Organization", exp.organization],
      ["Category", cat?.label ?? exp.category],
      ["Status", label(EXPERIENCE_STATUSES, exp.status)],
      ["Dates", exp.start_date ? `${niceDate(exp.start_date)} – ${exp.end_date ? niceDate(exp.end_date) : "present"}` : ""],
      ["Clinical", exp.clinical ? `Yes · ${label(PATIENT_CONTACT, exp.patient_contact)} patient contact` : "No"],
      ["Shadowing", [exp.shadowing_specialty, exp.shadowing_degree].filter(Boolean).join(" · ")],
      ["Typical", exp.typical_hours_per_week ? `${fmtHours(exp.typical_hours_per_week)} h / week` : ""],
      ["Location", [exp.city, exp.state, exp.country].filter(Boolean).join(", ")],
      ["Contact", [exp.contact_name, exp.contact_title].filter(Boolean).join(", ")],
      ["Email / phone", [exp.contact_email, exp.contact_phone].filter(Boolean).join(" · ")],
    ] as [string, string][]
  ).filter(([, v]) => v);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button className={btnCls} onClick={() => openCapture("hours", { experience_id: exp.id })}>
          + Log hours
        </button>
        <button className={quietBtnCls} onClick={() => setBackfill(true)}>
          Add past hours
        </button>
        <button className={quietBtnCls} onClick={() => setEditing(true)}>
          Edit
        </button>
        {features.workshop && (
          <button className={quietBtnCls} onClick={() => openCapture("note", { experience_id: exp.id })}>
            + Note
          </button>
        )}
      </div>

      <section className={panelCls}>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-3 text-sm">
              <dt className="w-28 shrink-0 text-faint">{k}</dt>
              <dd className="text-subtle">{v}</dd>
            </div>
          ))}
        </dl>
        {exp.summary && <p className="mt-4 whitespace-pre-wrap border-t border-line pt-4 text-sm text-prose">{exp.summary}</p>}
        {exp.meaningful_candidate && <p className="mt-3 text-xs text-accent">★ Possible “most meaningful” entry</p>}
        {exp.links.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-3">
            {exp.links.map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noreferrer" className="text-sm text-accent hover:underline">
                {l.label || l.url} ↗
              </a>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className={`${labelCls} mb-2`}>Hour log ({logs.length})</h2>
        {logs.length === 0 ? (
          <p className="text-sm text-faint">No hours yet. Log today’s, or use “Add past hours” to backfill.</p>
        ) : (
          <HourTable logs={logs} today={today} />
        )}
      </section>

      {features.workshop && notes.length > 0 && (
        <section>
          <h2 className={`${labelCls} mb-2`}>Workshop notes ({notes.length})</h2>
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="rounded border border-line bg-surface p-3">
                <div className="mb-1 flex gap-2 text-xs text-faint">
                  <span className={badgeCls}>{label(NOTE_KINDS, n.kind)}</span>
                  {shortDate(n.date)}
                </div>
                {n.title && <p className="text-sm font-medium text-prose">{n.title}</p>}
                <p className="line-clamp-3 whitespace-pre-wrap text-sm text-subtle">{n.body}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex gap-4 border-t border-line pt-4">
        <button className={ghostCls} onClick={() => archive(!exp.archived_at)}>
          {exp.archived_at ? "Unarchive" : "Archive"}
        </button>
        <button className={dangerCls} onClick={destroy}>
          Delete for good
        </button>
      </div>

      <Backfill open={backfill} onClose={() => setBackfill(false)} exp={exp} />
    </div>
  );
}

function HourTable({ logs, today }: { logs: HourLog[]; today: string }) {
  const router = useRouter();
  const [edit, setEdit] = useState<HourLog | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? logs : logs.slice(0, 50);

  async function save() {
    if (!edit) return;
    try {
      await api(`hours/${edit.id}`, "PATCH", { date: edit.date, hours: edit.hours, note: edit.note });
      setEdit(null);
      setError("");
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  async function remove(l: HourLog) {
    if (!confirm(`Delete ${l.hours} h on ${shortDate(l.date)}?`)) return;
    await api(`hours/${l.id}`, "DELETE");
    router.refresh();
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-faint">
            <th className="px-3 py-2 font-normal">Date</th>
            <th className="px-3 py-2 font-normal">Hours</th>
            <th className="px-3 py-2 font-normal">Note</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {shown.map((l) =>
            edit?.id === l.id ? (
              <tr key={l.id} className="border-b border-line bg-lift last:border-0">
                <td className="px-2 py-1.5">
                  <input type="date" value={edit.date} max={today} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className={inputCls} />
                </td>
                <td className="px-2 py-1.5">
                  <input type="number" step="0.25" min="0.25" value={edit.hours} onChange={(e) => setEdit({ ...edit, hours: Number(e.target.value) })} className={`${inputCls} w-20`} />
                </td>
                <td className="px-2 py-1.5">
                  <input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} className={`${inputCls} w-full`} />
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right">
                  <button className={`${ghostCls} mr-3 text-accent`} onClick={save}>
                    Save
                  </button>
                  <button className={ghostCls} onClick={() => setEdit(null)}>
                    Cancel
                  </button>
                  {error && <p className="text-xs text-danger">{error}</p>}
                </td>
              </tr>
            ) : (
              <tr key={l.id} className="border-b border-line last:border-0">
                <td className="whitespace-nowrap px-3 py-2 text-subtle">{niceDate(l.date)}</td>
                <td className="px-3 py-2 text-prose">{fmtHours(l.hours)}</td>
                <td className="px-3 py-2 text-subtle">
                  {l.note}
                  {l.source === "backfill" && <span className={`${badgeCls} ml-2`}>backfill</span>}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <button className={`${ghostCls} mr-3`} onClick={() => setEdit(l)}>
                    Edit
                  </button>
                  <button className={dangerCls} onClick={() => remove(l)}>
                    Delete
                  </button>
                </td>
              </tr>
            )
          )}
        </tbody>
      </table>
      {logs.length > 50 && !showAll && (
        <button className={`${ghostCls} w-full py-2`} onClick={() => setShowAll(true)}>
          Show all {logs.length}
        </button>
      )}
    </div>
  );
}

function Backfill({ open, onClose, exp }: { open: boolean; onClose: () => void; exp: Experience }) {
  const router = useRouter();
  const [start, setStart] = useState(exp.start_date ?? "");
  const [end, setEnd] = useState("");
  const [mode, setMode] = useState<"week" | "total">("week");
  const [amount, setAmount] = useState<number | "">(exp.typical_hours_per_week ?? "");
  const [preview, setPreview] = useState<{ date: string; hours: number }[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const payload = () => ({ start, end, per_week: mode === "week" ? amount : null, total: mode === "total" ? amount : null });

  async function doPreview(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const r = await api<{ entries: { date: string; hours: number }[] }>(`experiences/${exp.id}/backfill`, "POST", { ...payload(), preview: true });
      setPreview(r.entries);
    } catch (err) {
      setError(errMsg(err));
    }
  }
  async function confirmIt() {
    setBusy(true);
    try {
      await api(`experiences/${exp.id}/backfill`, "POST", payload());
      setPreview(null);
      onClose();
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  const total = preview?.reduce((s, x) => s + x.hours, 0) ?? 0;

  return (
    <Modal
      open={open}
      onClose={() => {
        setPreview(null);
        onClose();
      }}
      title="Add past hours"
    >
      {!preview ? (
        <form onSubmit={doPreview} className="space-y-4">
          <p className="text-sm text-faint">Spread hours over a date range, one entry per week, marked as backfill. You’ll see the entries before anything is saved.</p>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-col gap-1">
              <span className={labelCls}>From</span>
              <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
            </label>
            <label className="flex flex-col gap-1">
              <span className={labelCls}>To</span>
              <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={mode} onChange={(e) => setMode(e.target.value as "week" | "total")} className={inputCls}>
              <option value="week">Hours per week</option>
              <option value="total">Total hours</option>
            </select>
            <input type="number" min="0.25" step="0.25" required value={amount} onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))} className={`${inputCls} w-24`} />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className={btnCls}>Preview</button>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-subtle">
            {preview.length} weekly entries, {fmtHours(total)} h in all.
          </p>
          <div className="thin-scroll max-h-64 overflow-y-auto rounded border border-line">
            {preview.map((p) => (
              <div key={p.date} className="flex justify-between border-b border-line px-3 py-1.5 text-sm last:border-0">
                <span className="text-subtle">{niceDate(p.date)}</span>
                <span className="text-prose">{fmtHours(p.hours)} h</span>
              </div>
            ))}
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-2">
            <button className={btnCls} onClick={confirmIt} disabled={busy || !preview.length}>
              Add {preview.length} entries
            </button>
            <button className={quietBtnCls} onClick={() => setPreview(null)}>
              Back
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
