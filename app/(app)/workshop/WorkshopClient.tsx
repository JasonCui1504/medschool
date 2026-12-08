"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { label, NOTE_KINDS, NOTE_USES, REFLECTION_PROMPTS, STRENGTHS } from "@/lib/lists";
import { promptIndexFor } from "@/lib/prompts";
import { niceDate } from "@/lib/time";
import type { Note } from "@/lib/types";
import { useApp } from "../../components/AppConfig";
import { api, badgeCls, chipCls, errMsg, ghostCls, inputCls, labelCls, panelCls } from "../../ui";
import NoteEditor from "./NoteEditor";

export default function WorkshopClient({ notes, today }: { notes: Note[]; today: string }) {
  const router = useRouter();
  const { features, capture, competencies } = useApp();
  const [kind, setKind] = useState("reflection");
  const [body, setBody] = useState("");
  const [promptIdx, setPromptIdx] = useState(() => promptIndexFor(today));
  const [usePrompt, setUsePrompt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [coverage, setCoverage] = useState(true);
  const [f, setF] = useState({ kind: "", exp: "", comp: "", theme: "", use: "", strength: "", q: "" });

  const expName = useMemo(() => Object.fromEntries(capture.experiences.map((e) => [e.id, e.title])), [capture.experiences]);
  const allThemes = useMemo(() => [...new Set(notes.flatMap((n) => n.themes))].sort(), [notes]);
  const prompt = REFLECTION_PROMPTS[promptIdx];

  async function save() {
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api("notes", "POST", { kind, body, date: today, title: usePrompt ? prompt : "" });
      setBody("");
      setUsePrompt(false);
      router.refresh();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const q = f.q.trim().toLowerCase();
  const shown = notes.filter(
    (n) =>
      (!f.kind || n.kind === f.kind) &&
      (!f.exp || String(n.experience_id) === f.exp) &&
      (!f.comp || n.competencies.includes(f.comp)) &&
      (!f.theme || n.themes.includes(f.theme)) &&
      (!f.use || n.uses.includes(f.use)) &&
      (!f.strength || n.strength === f.strength) &&
      (!q || `${n.title} ${n.body}`.toLowerCase().includes(q))
  );
  const filtered = Object.values(f).some(Boolean);
  const sel = (key: keyof typeof f, placeholder: string, options: { value: string; label: string }[]) =>
    options.length > 0 && (
      <select value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={`${inputCls} py-1 text-xs`} aria-label={placeholder}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      <div className="min-w-0 flex-1">
        <div className={`${panelCls} mb-6`}>
          {features.prompts && (
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <button className={`text-left ${usePrompt ? "text-accent" : "text-subtle hover:text-prose"}`} onClick={() => setUsePrompt(!usePrompt)} title="Answer this prompt">
                {usePrompt ? "Answering: " : ""}
                {prompt}
              </button>
              <button className={ghostCls} onClick={() => setPromptIdx((i) => (i + 1 + Math.floor(Math.random() * (REFLECTION_PROMPTS.length - 1))) % REFLECTION_PROMPTS.length)}>
                Shuffle
              </button>
            </div>
          )}
          <textarea
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                save();
              }
            }}
            placeholder="Write down a moment, an idea, a question…"
            className={`${inputCls} w-full`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {NOTE_KINDS.map((k) => (
              <button key={k.key} className={chipCls(kind === k.key)} onClick={() => setKind(k.key)}>
                {k.label}
              </button>
            ))}
            <span className="ml-auto hidden text-[11px] text-faint sm:inline">Enter to save · Shift+Enter for a new line</span>
            <button onClick={save} disabled={busy || !body.trim()} className="rounded border border-accent bg-accent-dim px-3 py-1 text-sm text-prose hover:bg-accent disabled:opacity-50 sm:hidden">
              Save
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>

        {notes.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search" className={`${inputCls} w-36 py-1 text-xs`} />
            {sel("kind", "Any kind", NOTE_KINDS.map((k) => ({ value: k.key, label: k.label })))}
            {sel("exp", "Any experience", capture.experiences.filter((e) => notes.some((n) => n.experience_id === e.id)).map((e) => ({ value: String(e.id), label: e.title })))}
            {sel("comp", "Any competency", competencies.map((c) => ({ value: c, label: c })))}
            {sel("theme", "Any theme", allThemes.map((t) => ({ value: t, label: t })))}
            {sel("use", "Any use", NOTE_USES.map((u) => ({ value: u.key, label: u.label })))}
            {sel("strength", "Any strength", STRENGTHS.map((s) => ({ value: s.key, label: s.label })))}
            {filtered && (
              <button className={ghostCls} onClick={() => setF({ kind: "", exp: "", comp: "", theme: "", use: "", strength: "", q: "" })}>
                Clear
              </button>
            )}
          </div>
        )}

        {notes.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">Nothing here yet. Write down one moment from this week above.</p>
        ) : (
          <div className="space-y-3">
            {shown.map((n) =>
              open === n.id ? (
                <div key={n.id} className="rounded-lg border border-accent/60 bg-surface p-4">
                  <NoteEditor note={n} onClose={() => setOpen(null)} />
                </div>
              ) : (
                <button key={n.id} onClick={() => setOpen(n.id)} className="block w-full rounded-lg border border-line bg-surface p-4 text-left transition-colors hover:border-faint">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-faint">
                    {n.pinned && <span className="text-accent">★</span>}
                    <span className={badgeCls}>{label(NOTE_KINDS, n.kind)}</span>
                    <span>{niceDate(n.date)}</span>
                    {n.experience_id && expName[n.experience_id] && <span>· {expName[n.experience_id]}</span>}
                    {n.strength !== "raw" && <span className="ml-auto text-subtle">{label(STRENGTHS, n.strength)}</span>}
                  </div>
                  {n.title && <p className="mb-0.5 text-sm font-medium text-prose">{n.title}</p>}
                  <p className="line-clamp-3 whitespace-pre-wrap text-sm text-subtle">{n.body}</p>
                  {(n.competencies.length > 0 || n.themes.length > 0 || n.uses.length > 0) && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {n.uses.map((u) => (
                        <span key={u} className="rounded bg-accent-dim/60 px-1.5 py-0.5 text-[11px] text-prose">
                          {label(NOTE_USES, u)}
                        </span>
                      ))}
                      {n.competencies.map((c) => (
                        <span key={c} className={badgeCls}>
                          {c}
                        </span>
                      ))}
                      {n.themes.map((t) => (
                        <span key={t} className="px-1 text-[11px] text-faint">
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              )
            )}
            {!shown.length && <p className="py-6 text-center text-sm text-faint">No notes match these filters.</p>}
          </div>
        )}
      </div>

      <aside className="lg:w-72 lg:shrink-0">
        <div className={`${panelCls} lg:sticky lg:top-24`}>
          <button className="flex w-full items-center justify-between" onClick={() => setCoverage(!coverage)}>
            <span className={labelCls}>Competency coverage</span>
            <span className="text-xs text-faint">{coverage ? "−" : "+"}</span>
          </button>
          {coverage && (
            <ul className="mt-3 space-y-1.5">
              {competencies.map((c) => {
                const tagged = notes.filter((n) => n.competencies.includes(c));
                const strong = tagged.filter((n) => n.strength === "strong").length;
                return (
                  <li key={c}>
                    <button onClick={() => setF({ ...f, comp: f.comp === c ? "" : c })} className={`flex w-full justify-between gap-2 text-left text-xs ${tagged.length ? "text-subtle hover:text-prose" : "text-faint/50"} ${f.comp === c ? "text-accent" : ""}`}>
                      <span>{c}</span>
                      <span className="whitespace-nowrap">
                        {tagged.length}
                        {strong > 0 && <span className="text-accent"> · {strong}★</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {coverage && <p className="mt-3 text-[11px] text-faint">Faded = no notes yet. ★ = strong stories.</p>}
        </div>
      </aside>
    </div>
  );
}
