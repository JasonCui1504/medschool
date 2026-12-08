"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEADLINE_KINDS } from "@/lib/lists";
import { addDays } from "@/lib/time";
import type { Deadline, TimelineItem } from "@/lib/types";
import { openCapture, useApp } from "../../components/AppConfig";
import Modal from "../../components/Modal";
import { Empty } from "../../components/Page";
import TimelineRow from "../../components/TimelineRow";
import { api, btnCls, chipCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, quietBtnCls } from "../../ui";

const SOURCES = [
  { key: "deadline", label: "Deadlines" },
  { key: "program", label: "Programs" },
  { key: "school", label: "Schools" },
  { key: "plan", label: "Plan" },
  { key: "countdown", label: "Targets" },
] as const;

export default function TimelineClient({ items, deadlines, today, editId }: { items: TimelineItem[]; deadlines: Deadline[]; today: string; editId: number | null }) {
  const router = useRouter();
  const [sources, setSources] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Deadline | null>(() => deadlines.find((d) => d.id === editId) ?? null);

  const shown = items.filter((i) => (!sources.length || sources.includes(i.source)) && (!category || i.category === category));
  const week = addDays(today, 7);
  const month = addDays(today, 30);
  const open = shown.filter((i) => !i.done);
  const groups = [
    { label: "Overdue", items: open.filter((i) => i.urgency === "overdue"), tone: "text-danger" },
    { label: "This week", items: open.filter((i) => i.date >= today && i.date <= week) },
    { label: "Next 30 days", items: open.filter((i) => i.date > week && i.date <= month) },
    { label: "Later", items: open.filter((i) => i.date > month) },
  ];
  const done = shown.filter((i) => i.done).reverse();
  const cats = [...new Set(items.map((i) => i.category).filter(Boolean))] as string[];

  const add = (
    <button className={btnCls} onClick={() => openCapture("deadline")}>
      + Add deadline
    </button>
  );

  if (!items.length) {
    return (
      <Empty text="Nothing dated yet. Add a deadline, give a program step a due date, or set your submit target in Settings → Goals.">{add}</Empty>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {SOURCES.map((s) => (
          <button key={s.key} className={chipCls(sources.includes(s.key))} onClick={() => setSources((x) => (x.includes(s.key) ? x.filter((k) => k !== s.key) : [...x, s.key]))}>
            {s.label}
          </button>
        ))}
        {cats.length > 0 && (
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} py-1 text-xs`} aria-label="Category">
            <option value="">Any category</option>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
        <span className="ml-auto">{add}</span>
      </div>
      {groups.map(
        (g) =>
          g.items.length > 0 && (
            <section key={g.label} className="mb-6">
              <h2 className={`${labelCls} mb-1 border-b border-line pb-1 ${g.tone ?? ""}`}>
                {g.label} <span className="text-faint">({g.items.length})</span>
              </h2>
              {g.items.map((i) => (
                <div key={i.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <TimelineRow item={i} today={today} />
                  </div>
                  {i.id.startsWith("deadline:") && (
                    <button className={ghostCls} onClick={() => setEditing(deadlines.find((d) => `deadline:${d.id}` === i.id) ?? null)}>
                      Edit
                    </button>
                  )}
                </div>
              ))}
            </section>
          )
      )}
      {!open.length && <p className="mb-6 text-sm text-faint">Nothing open. All caught up.</p>}
      {done.length > 0 && (
        <details>
          <summary className={`${ghostCls} cursor-pointer`}>Done ({done.length})</summary>
          <div className="mt-2">
            {done.map((i) => (
              <TimelineRow key={i.id} item={i} today={today} />
            ))}
          </div>
        </details>
      )}
      <Modal
        open={!!editing}
        onClose={() => {
          setEditing(null);
          if (editId) router.replace("/timeline");
        }}
        title="Edit deadline"
      >
        {editing && (
          <DeadlineEditor
            d={editing}
            onDone={() => {
              setEditing(null);
              router.replace("/timeline");
              router.refresh();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function DeadlineEditor({ d: initial, onDone }: { d: Deadline; onDone: () => void }) {
  const { capture, deadlineCategories } = useApp();
  const [d, setD] = useState(initial);
  const [remind, setRemind] = useState(initial.remind.join(", "));
  const [error, setError] = useState("");
  const set = <K extends keyof Deadline>(k: K, v: Deadline[K]) => setD((x) => ({ ...x, [k]: v }));
  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = remind
        .split(/[,\s]+/)
        .map(Number)
        .filter((n) => Number.isInteger(n) && n >= 0);
      await api(`deadlines/${d.id}`, "PATCH", { ...d, remind: r });
      onDone();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  async function remove() {
    if (!confirm("Delete this deadline?")) return;
    await api(`deadlines/${d.id}`, "DELETE");
    onDone();
  }
  const inp = `${inputCls} w-full`;
  const f = (lbl: string, el: React.ReactNode) => (
    <label className="flex flex-col gap-1">
      <span className={labelCls}>{lbl}</span>
      {el}
    </label>
  );
  return (
    <form onSubmit={save} className="space-y-3">
      {f("Title", <input required value={d.title} onChange={(e) => set("title", e.target.value)} className={inp} />)}
      <div className="grid grid-cols-2 gap-3">
        {f("Date", <input type="date" required value={d.date} onChange={(e) => set("date", e.target.value)} className={inp} />)}
        {f("Time (optional)", <input type="time" value={d.time ?? ""} onChange={(e) => set("time", e.target.value || null)} className={inp} />)}
        {f(
          "Kind",
          <select value={d.kind} onChange={(e) => set("kind", e.target.value)} className={inp}>
            {DEADLINE_KINDS.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
        )}
        {f(
          "Category",
          <select value={d.category} onChange={(e) => set("category", e.target.value)} className={inp}>
            <option value="">None</option>
            {[...new Set([...deadlineCategories, d.category].filter(Boolean))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
      </div>
      {f(
        "Program",
        <select value={d.program_id ?? ""} onChange={(e) => set("program_id", Number(e.target.value) || null)} className={inp}>
          <option value="">Not tied to a program</option>
          {capture.programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
      {f("Remind (days before, for phone reminders later)", <input value={remind} onChange={(e) => setRemind(e.target.value)} placeholder="7, 1, 0" className={inp} />)}
      {f("Link", <input value={d.link} onChange={(e) => set("link", e.target.value)} placeholder="https://" className={inp} />)}
      {f("Notes", <textarea rows={3} value={d.notes} onChange={(e) => set("notes", e.target.value)} className={inp} />)}
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex items-center gap-2">
        <button className={btnCls}>Save</button>
        <button type="button" className={quietBtnCls} onClick={onDone}>
          Cancel
        </button>
        <button type="button" className={`${dangerCls} ml-auto`} onClick={remove}>
          Delete
        </button>
      </div>
    </form>
  );
}
