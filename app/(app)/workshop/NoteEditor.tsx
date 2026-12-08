"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { NOTE_KINDS, NOTE_USES, STRENGTHS } from "@/lib/lists";
import type { Note } from "@/lib/types";
import { useApp } from "../../components/AppConfig";
import { api, btnCls, chipCls, dangerCls, errMsg, inputCls, labelCls, quietBtnCls } from "../../ui";

/** Inline editor for one Workshop note: text, tags, uses, strength, pin. */
export default function NoteEditor({ note, onClose }: { note: Note; onClose: () => void }) {
  const router = useRouter();
  const { capture, competencies, themes } = useApp();
  const [d, setD] = useState(note);
  const [themeInput, setThemeInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof Note>(k: K, v: Note[K]) => setD((x) => ({ ...x, [k]: v }));
  const toggle = (k: "competencies" | "uses" | "themes", v: string) => set(k, d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v]);
  const allThemes = [...new Set([...themes, ...d.themes])];

  async function save() {
    setBusy(true);
    try {
      const extra = themeInput.trim() ? [...d.themes, themeInput.trim().toLowerCase()] : d.themes;
      await api(`notes/${note.id}`, "PATCH", { ...d, themes: extra });
      router.refresh();
      onClose();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  async function remove() {
    if (!confirm("Delete this note for good?")) return;
    await api(`notes/${note.id}`, "DELETE");
    router.refresh();
    onClose();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {NOTE_KINDS.map((k) => (
          <button type="button" key={k.key} className={chipCls(d.kind === k.key)} onClick={() => set("kind", k.key)}>
            {k.label}
          </button>
        ))}
      </div>
      <input value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Title (optional)" className={`${inputCls} w-full`} />
      <textarea autoFocus rows={6} value={d.body} onChange={(e) => set("body", e.target.value)} className={`${inputCls} w-full`} />
      <div className="flex flex-wrap gap-3">
        <input type="date" value={d.date} onChange={(e) => e.target.value && set("date", e.target.value)} className={inputCls} aria-label="Date" />
        <select value={d.experience_id ?? ""} onChange={(e) => set("experience_id", Number(e.target.value) || null)} className={inputCls} aria-label="Experience">
          <option value="">No linked experience</option>
          {capture.experiences.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title}
            </option>
          ))}
        </select>
        <select value={d.strength} onChange={(e) => set("strength", e.target.value)} className={inputCls} aria-label="Strength">
          {STRENGTHS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label} story
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input type="checkbox" checked={d.pinned} onChange={(e) => set("pinned", e.target.checked)} className="accent-[var(--accent)]" />
          Pinned
        </label>
      </div>
      <div>
        <p className={`${labelCls} mb-1.5`}>Could be used for</p>
        <div className="flex flex-wrap gap-1.5">
          {NOTE_USES.map((u) => (
            <button type="button" key={u.key} className={chipCls(d.uses.includes(u.key))} onClick={() => toggle("uses", u.key)}>
              {u.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className={`${labelCls} mb-1.5`}>Competencies</p>
        <div className="flex flex-wrap gap-1.5">
          {competencies.map((c) => (
            <button type="button" key={c} className={chipCls(d.competencies.includes(c))} onClick={() => toggle("competencies", c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className={`${labelCls} mb-1.5`}>Themes</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {allThemes.map((t) => (
            <button type="button" key={t} className={chipCls(d.themes.includes(t))} onClick={() => toggle("themes", t)}>
              {t}
            </button>
          ))}
          <input
            value={themeInput}
            onChange={(e) => setThemeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && themeInput.trim()) {
                e.preventDefault();
                const t = themeInput.trim().toLowerCase();
                if (!d.themes.includes(t)) set("themes", [...d.themes, t]);
                setThemeInput("");
              }
            }}
            placeholder="+ new theme"
            className={`${inputCls} w-32 py-1 text-xs`}
          />
        </div>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex items-center gap-2">
        <button className={btnCls} onClick={save} disabled={busy || !(d.body.trim() || d.title.trim())}>
          Save
        </button>
        <button className={quietBtnCls} onClick={onClose}>
          Cancel
        </button>
        <button className={`${dangerCls} ml-auto`} onClick={remove}>
          Delete
        </button>
      </div>
    </div>
  );
}
