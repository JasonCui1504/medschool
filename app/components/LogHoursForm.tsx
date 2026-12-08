"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays } from "@/lib/time";
import { api, btnCls, chipCls, errMsg, inputCls } from "../ui";
import { useApp } from "./AppConfig";

/**
 * Log hours: experience, date (Today / Yesterday chips), hours (stepper and
 * 1–4 chips), optional note. Used by Quick capture and the dashboard box.
 */
export default function LogHoursForm({
  onSaved,
  compact,
  presetExperience,
}: {
  onSaved: (r: { experienceId: number; hours: number; date: string }) => void;
  compact?: boolean;
  presetExperience?: number;
}) {
  const { capture } = useApp();
  const active = capture.experiences.filter((e) => e.status === "active" || e.status === "planned");
  const options = active.length ? active : capture.experiences;
  const [exp, setExp] = useState<number | "">(presetExperience ?? options[0]?.id ?? "");
  const [date, setDate] = useState(capture.today);
  const [hours, setHours] = useState(2);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const yesterday = addDays(capture.today, -1);

  if (!capture.experiences.length) {
    return (
      <p className="text-sm text-faint">
        Add an experience first.{" "}
        <Link href="/experiences/new" className="text-accent hover:underline">
          New experience
        </Link>
      </p>
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!exp) return setError("Pick an experience.");
    setBusy(true);
    setError("");
    try {
      await api("hours", "POST", { experience_id: exp, date, hours, note });
      setNote("");
      onSaved({ experienceId: Number(exp), hours, date });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  const step = (d: number) => setHours((h) => Math.max(0.25, Math.min(24, Math.round((h + d) * 4) / 4)));

  return (
    <form onSubmit={save} className="space-y-3">
      <select value={exp} onChange={(e) => setExp(Number(e.target.value) || "")} className={`${inputCls} w-full py-2`} aria-label="Experience">
        {capture.experiences.map((e) => (
          <option key={e.id} value={e.id}>
            {e.title}
            {e.status === "ended" || e.status === "paused" ? ` (${e.status})` : ""}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={chipCls(date === capture.today)} onClick={() => setDate(capture.today)}>
          Today
        </button>
        <button type="button" className={chipCls(date === yesterday)} onClick={() => setDate(yesterday)}>
          Yesterday
        </button>
        <input type="date" value={date} max={addDays(capture.today, 1)} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${inputCls} py-1`} aria-label="Date" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded border border-line">
          <button type="button" onClick={() => step(-0.25)} className="px-3 py-1.5 text-subtle hover:text-prose" aria-label="Less">
            −
          </button>
          <input
            type="number"
            inputMode="decimal"
            step="0.25"
            min="0.25"
            max="24"
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="w-16 bg-transparent py-1.5 text-center text-sm text-prose outline-none"
            aria-label="Hours"
          />
          <button type="button" onClick={() => step(0.25)} className="px-3 py-1.5 text-subtle hover:text-prose" aria-label="More">
            +
          </button>
        </div>
        <span className="text-xs text-faint">h</span>
        {[1, 2, 3, 4].map((h) => (
          <button key={h} type="button" className={chipCls(hours === h)} onClick={() => setHours(h)}>
            {h}
          </button>
        ))}
      </div>
      {!compact && (
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional): triage, 3 pts, Spanish interpreting" className={`${inputCls} w-full`} maxLength={500} />
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className={`${btnCls} w-full py-2`} disabled={busy || !exp || !(hours > 0)}>
        {busy ? "Logging…" : `Log ${hours} h`}
      </button>
    </form>
  );
}
