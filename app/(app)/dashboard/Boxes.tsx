"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BoxView } from "@/lib/boxes";
import type { DashData } from "@/lib/dashboard";
import { label, NOTE_KINDS, PROGRAM_STATUSES, REFLECTION_PROMPTS } from "@/lib/lists";
import { addDays, daysBetween, niceDate, shortDate } from "@/lib/time";
import { openCapture, useApp } from "../../components/AppConfig";
import Bar from "../../components/Bar";
import HoursStrip from "../../components/HoursStrip";
import LogHoursForm from "../../components/LogHoursForm";
import TimelineRow from "../../components/TimelineRow";
import { api, badgeCls, errMsg, ghostCls, inputCls } from "../../ui";

// The dashboard boxes. Each has an empty state, and is used by both the
// desktop grid and the phone stack.

export function BoxContent({ view, opt, data, onOpt }: { view: BoxView; opt?: string; data: DashData; onOpt?: (o: string) => void }) {
  switch (view) {
    case "coming":
      return <ComingUp data={data} days={Number(opt) || 30} onOpt={onOpt} />;
    case "attention":
      return <NeedsAttention data={data} />;
    case "countdown":
      return <CountdownBox data={data} opt={opt} onOpt={onOpt} />;
    case "hours":
      return <HoursStrip totals={data.totals} compact />;
    case "quicklog":
      return <QuickLog />;
    case "notes":
      return <RecentNotes data={data} />;
    case "prompt":
      return <PromptBox data={data} />;
    case "programs":
      return <ProgramsBox data={data} />;
  }
}

function ComingUp({ data, days, onOpt }: { data: DashData; days: number; onOpt?: (o: string) => void }) {
  const end = addDays(data.today, days);
  const items = data.upcoming.filter((i) => i.date <= end);
  return (
    <div>
      {onOpt && (
        <div className="mb-1 flex gap-2 text-[11px]">
          {[14, 30, 90].map((d) => (
            <button key={d} className={d === days ? "text-accent" : "text-faint hover:text-prose"} onClick={() => onOpt(String(d))}>
              {d} days
            </button>
          ))}
        </div>
      )}
      {items.length ? (
        items.map((i) => <TimelineRow key={i.id} item={i} today={data.today} compact />)
      ) : (
        <p className="py-2 text-sm text-faint">
          Nothing in the next {days} days.{" "}
          <button className="text-accent hover:underline" onClick={() => openCapture("deadline")}>
            Add a deadline
          </button>
        </p>
      )}
    </div>
  );
}

function NeedsAttention({ data }: { data: DashData }) {
  const urgent = data.upcoming.filter((i) => i.urgency === "overdue" || i.urgency === "soon");
  if (!urgent.length && !data.stale.length) return <p className="py-1 text-sm text-accent">All good. Nothing overdue or due in the next 3 days.</p>;
  return (
    <div className="grid gap-x-6 sm:grid-cols-2">
      <div>
        {urgent.map((i) => (
          <TimelineRow key={i.id} item={i} today={data.today} compact />
        ))}
      </div>
      {data.stale.length > 0 && (
        <div>
          {data.stale.map((e) => (
            <div key={e.id} className="flex items-center gap-2 py-1.5 text-sm">
              <span className="text-warn">◷</span>
              <Link href={`/experiences/${e.id}`} className="min-w-0 flex-1 truncate text-prose hover:underline">
                {e.title}
              </Link>
              <span className="whitespace-nowrap text-xs text-faint">{e.days === null ? "never logged" : `${e.days} days`}</span>
              <button className="text-xs text-accent hover:underline" onClick={() => openCapture("hours", { experience_id: e.id })}>
                Log
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CountdownBox({ data, opt, onOpt }: { data: DashData; opt?: string; onOpt?: (o: string) => void }) {
  const choices = data.upcoming.filter((i) => !i.done && i.urgency !== "overdue");
  const targets = choices.filter((i) => i.source === "countdown");
  // "auto": the submit target, else the nearest target, else the nearest item.
  const chosen = (opt && choices.find((i) => i.id === opt)) || choices.find((i) => i.id === "countdown:submit") || targets[0] || choices[0];
  if (!chosen) {
    return (
      <p className="text-sm text-faint">
        No upcoming date. Set your submit target or MCAT date in{" "}
        <Link href="/settings#goals" className="text-accent hover:underline">
          Settings → Goals
        </Link>
        .
      </p>
    );
  }
  const days = daysBetween(data.today, chosen.date);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 items-center gap-4">
        <span className="text-5xl font-light tabular-nums text-prose">{days}</span>
        <span className="min-w-0">
          <span className="block text-xs text-faint">{days === 1 ? "day until" : "days until"}</span>
          <span className="block truncate text-sm text-subtle">{chosen.title}</span>
          <span className="block text-xs text-faint">{niceDate(chosen.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</span>
        </span>
      </div>
      {onOpt && choices.length > 1 && (
        <select value={opt ?? ""} onChange={(e) => onOpt(e.target.value)} className={`${inputCls} mt-1 w-full py-0.5 text-[11px]`} aria-label="Count down to">
          <option value="">Automatic (submit target)</option>
          {choices.slice(0, 40).map((i) => (
            <option key={i.id} value={i.id}>
              {shortDate(i.date)} · {i.title}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function QuickLog() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div>
      {msg && <p className="mb-2 text-xs text-accent">{msg}</p>}
      <LogHoursForm
        compact
        onSaved={(r) => {
          setMsg(`Logged ${r.hours} h.`);
          router.refresh();
        }}
      />
    </div>
  );
}

function RecentNotes({ data }: { data: DashData }) {
  return (
    <div>
      {data.notes.length === 0 && <p className="text-sm text-faint">No notes yet.</p>}
      {data.notes.map((n) => (
        <Link key={n.id} href="/workshop" className="block border-b border-line py-1.5 last:border-0">
          <span className="mb-0.5 flex gap-2 text-[11px] text-faint">
            <span>{label(NOTE_KINDS, n.kind)}</span>
            <span>{shortDate(n.date)}</span>
          </span>
          <span className="line-clamp-2 text-sm text-subtle">{n.title || n.body}</span>
        </Link>
      ))}
      <button className={`${ghostCls} mt-2`} onClick={() => openCapture("note")}>
        + Add a note
      </button>
    </div>
  );
}

function PromptBox({ data }: { data: DashData }) {
  const router = useRouter();
  const [idx, setIdx] = useState(data.promptIndex);
  const [body, setBody] = useState("");
  const [msg, setMsg] = useState("");
  const prompt = REFLECTION_PROMPTS[idx];
  async function save() {
    try {
      await api("notes", "POST", { kind: "reflection", title: prompt, body, date: data.today });
      setBody("");
      setMsg("Saved to the Workshop.");
      router.refresh();
    } catch (err) {
      setMsg(errMsg(err));
    }
  }
  return (
    <div className="flex h-full flex-col gap-2">
      <p className="text-sm text-prose">{prompt}</p>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3} className={`${inputCls} min-h-16 w-full flex-1`} placeholder="A few sentences…" />
      <div className="flex items-center gap-3">
        <button className="rounded border border-accent bg-accent-dim px-2.5 py-1 text-xs text-prose hover:bg-accent disabled:opacity-50" disabled={!body.trim()} onClick={save}>
          Save reflection
        </button>
        <button className={ghostCls} onClick={() => setIdx((i) => (i + 1) % REFLECTION_PROMPTS.length)}>
          Another question
        </button>
        {msg && <span className="text-xs text-accent">{msg}</span>}
      </div>
    </div>
  );
}

function ProgramsBox({ data }: { data: DashData }) {
  if (!data.programs.length)
    return (
      <p className="text-sm text-faint">
        No active programs.{" "}
        <Link href="/programs" className="text-accent hover:underline">
          Add one
        </Link>
      </p>
    );
  return (
    <div className="space-y-3">
      {data.programs.map((p) => (
        <Link key={p.id} href={`/programs/${p.id}`} className="block">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm text-prose">{p.name}</span>
            <span className={badgeCls}>{label(PROGRAM_STATUSES, p.status)}</span>
          </span>
          {p.next && (
            <span className={`block truncate text-xs ${p.next.due_date && p.next.due_date < data.today ? "text-danger" : "text-faint"}`}>
              Next: {p.next.label}
              {p.next.due_date && ` · ${shortDate(p.next.due_date)}`}
            </span>
          )}
          {p.total > 0 && (
            <span className="mt-1 flex items-center gap-2">
              <Bar value={p.done / p.total} />
              <span className="text-[11px] text-faint">
                {p.done}/{p.total}
              </span>
            </span>
          )}
        </Link>
      ))}
    </div>
  );
}

/** Whether a box's feature is on. */
export function useBoxAllowed() {
  const { features } = useApp();
  return (feature?: string) => !feature || features[feature as keyof typeof features];
}
