"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEADLINE_KINDS, NOTE_KINDS } from "@/lib/lists";
import { addDays } from "@/lib/time";
import { api, btnCls, chipCls, errMsg, ghostCls, inputCls, quietBtnCls } from "../ui";
import { useApp } from "./AppConfig";
import LogHoursForm from "./LogHoursForm";
import Modal from "./Modal";
import { navLinks } from "./nav";

type Mode = "hours" | "note" | "deadline" | "go";

/** Quick capture: "+ Log" in the header (and the phone's + button), ⌘K / Ctrl+K. */
export default function QuickCapture() {
  const router = useRouter();
  const { features, capture } = useApp();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("hours");
  const [preset, setPreset] = useState<Record<string, unknown>>({});
  const [reflectFor, setReflectFor] = useState<{ experienceId: number; date: string } | null>(null);
  const [flash, setFlash] = useState("");

  const show = useCallback((m: Mode, p?: Record<string, unknown>) => {
    setMode(m);
    setPreset(p ?? {});
    setReflectFor(null);
    setFlash("");
    setOpen(true);
  }, []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent).detail ?? {};
      show(d.mode ?? "hours", d.preset);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("go");
      }
    };
    window.addEventListener("capture:open", onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("capture:open", onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  const close = useCallback(() => setOpen(false), []);
  const done = (msg: string) => {
    router.refresh();
    setFlash(msg);
  };

  const tabs: { m: Mode; label: string; on: boolean }[] = [
    { m: "hours", label: "Log hours", on: features.experiences },
    { m: "note", label: "Note", on: features.workshop },
    { m: "deadline", label: "Deadline", on: true },
    { m: "go", label: "Go to…", on: true },
  ];

  return (
    <Modal open={open} onClose={close} title="Quick capture">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {tabs
          .filter((t) => t.on)
          .map((t) => (
            <button key={t.m} className={chipCls(mode === t.m)} onClick={() => show(t.m)}>
              {t.label}
            </button>
          ))}
      </div>
      {flash && !reflectFor && <p className="mb-3 rounded border border-accent/50 bg-accent-dim/40 px-3 py-2 text-sm text-prose">{flash}</p>}

      {mode === "hours" &&
        (reflectFor ? (
          <ReflectAfterLog
            {...reflectFor}
            onDone={(saved) => {
              setReflectFor(null);
              if (saved) done("Saved to the Workshop.");
              else setOpen(false);
            }}
          />
        ) : (
          <LogHoursForm
            presetExperience={typeof preset.experience_id === "number" ? preset.experience_id : undefined}
            onSaved={(r) => {
              const name = capture.experiences.find((e) => e.id === r.experienceId)?.title ?? "";
              done(`Logged ${r.hours} h for ${name}.`);
              if (features.reflect_after_log && features.workshop) setReflectFor({ experienceId: r.experienceId, date: r.date });
              else setOpen(false);
            }}
          />
        ))}
      {mode === "note" && <NoteForm presetExperience={preset.experience_id as number | undefined} onSaved={() => done("Saved to the Workshop.")} />}
      {mode === "deadline" && <DeadlineForm presetProgram={preset.program_id as number | undefined} onSaved={() => done("Deadline added.")} />}
      {mode === "go" && <GoTo onGo={close} onMode={(m) => show(m)} navs={navLinks(features)} />}
    </Modal>
  );
}

function ReflectAfterLog({ experienceId, date, onDone }: { experienceId: number; date: string; onDone: (saved: boolean) => void }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (!body.trim()) return onDone(false);
    setBusy(true);
    try {
      await api("notes", "POST", { kind: "reflection", body, date, experience_id: experienceId });
      onDone(true);
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-accent">Hours logged.</p>
      <label className="block text-sm text-prose">Anything stick with you today?</label>
      <textarea autoFocus rows={4} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputCls} w-full`} placeholder="A moment, a patient, a question…" />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button className={btnCls} onClick={save} disabled={busy || !body.trim()}>
          Save reflection
        </button>
        <button className={quietBtnCls} onClick={() => onDone(false)}>
          Skip
        </button>
      </div>
    </div>
  );
}

export function NoteForm({ presetExperience, onSaved }: { presetExperience?: number; onSaved: () => void }) {
  const { capture } = useApp();
  const [kind, setKind] = useState("reflection");
  const [body, setBody] = useState("");
  const [exp, setExp] = useState<number | "">(presetExperience ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("notes", "POST", { kind, body, date: capture.today, experience_id: exp || null });
      setBody("");
      onSaved();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {NOTE_KINDS.map((k) => (
          <button type="button" key={k.key} className={chipCls(kind === k.key)} onClick={() => setKind(k.key)}>
            {k.label}
          </button>
        ))}
      </div>
      <textarea autoFocus rows={4} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputCls} w-full`} placeholder="Write down a moment, an idea, a question…" />
      <select value={exp} onChange={(e) => setExp(Number(e.target.value) || "")} className={`${inputCls} w-full`} aria-label="Linked experience">
        <option value="">No linked experience</option>
        {capture.experiences.map((x) => (
          <option key={x.id} value={x.id}>
            {x.title}
          </option>
        ))}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className={btnCls} disabled={busy || !body.trim()}>
        Save note
      </button>
    </form>
  );
}

export function DeadlineForm({ presetProgram, onSaved }: { presetProgram?: number; onSaved: () => void }) {
  const { capture, deadlineCategories } = useApp();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(addDays(capture.today, 7));
  const [program, setProgram] = useState<number | "">(presetProgram ?? "");
  const [kind, setKind] = useState("deadline");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("deadlines", "POST", { title, date, program_id: program || null, kind, category });
      setTitle("");
      onSaved();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-3">
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Register for MCAT, Ask Dr. Lee by…" className={`${inputCls} w-full py-2`} />
      <div className="flex flex-wrap gap-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} aria-label="Date" required />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className={inputCls} aria-label="Kind">
          {DEADLINE_KINDS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} aria-label="Category">
          <option value="">No category</option>
          {deadlineCategories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {capture.programs.length > 0 && (
        <select value={program} onChange={(e) => setProgram(Number(e.target.value) || "")} className={`${inputCls} w-full`} aria-label="Program">
          <option value="">Not tied to a program</option>
          {capture.programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className={btnCls} disabled={busy || !title.trim() || !date}>
        Add deadline
      </button>
    </form>
  );
}

function GoTo({ onGo, onMode, navs }: { onGo: () => void; onMode: (m: Mode) => void; navs: { href: string; label: string }[] }) {
  const router = useRouter();
  const { capture, features } = useApp();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  type Item = { key: string; label: string; hint: string; run: () => void };
  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      onGo();
      router.push(href);
    };
    const all: Item[] = [
      ...(features.experiences ? [{ key: "a:hours", label: "Log hours", hint: "Action", run: () => onMode("hours") }] : []),
      ...(features.workshop ? [{ key: "a:note", label: "New note", hint: "Action", run: () => onMode("note") }] : []),
      { key: "a:deadline", label: "New deadline", hint: "Action", run: () => onMode("deadline") },
      ...navs.map((n) => ({ key: `p:${n.href}`, label: n.label, hint: "Page", run: go(n.href) })),
      { key: "p:/settings", label: "Settings", hint: "Page", run: go("/settings") },
      ...(features.experiences ? [{ key: "p:amcas", label: "AMCAS sheet", hint: "Page", run: go("/experiences/amcas") }] : []),
      ...(features.experiences ? capture.experiences.map((e) => ({ key: `e:${e.id}`, label: e.title, hint: "Experience", run: go(`/experiences/${e.id}`) })) : []),
      ...(features.programs ? capture.programs.map((p) => ({ key: `r:${p.id}`, label: p.name, hint: "Program", run: go(`/programs/${p.id}`) })) : []),
      ...(features.schools ? capture.schools.map((s) => ({ key: `s:${s.id}`, label: s.name, hint: "School", run: go(`/schools/${s.id}`) })) : []),
    ];
    const t = q.trim().toLowerCase();
    return t ? all.filter((i) => i.label.toLowerCase().includes(t)) : all;
  }, [q, capture, features, navs, onGo, onMode, router]);

  const current = Math.min(sel, Math.max(0, items.length - 1));
  return (
    <div>
      <input
        autoFocus
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setSel(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setSel(Math.min(items.length - 1, current + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSel(Math.max(0, current - 1));
          } else if (e.key === "Enter" && items[current]) {
            e.preventDefault();
            items[current].run();
          }
        }}
        placeholder="Jump to a page, experience or program…"
        className={`${inputCls} mb-3 w-full py-2`}
      />
      <div ref={listRef} className="thin-scroll max-h-[50vh] overflow-y-auto">
        {items.map((it, i) => (
          <button
            key={it.key}
            onClick={it.run}
            onMouseEnter={() => setSel(i)}
            className={`flex w-full items-center justify-between rounded px-2 py-2 text-left text-sm ${i === current ? "bg-lift text-prose" : "text-subtle"}`}
          >
            <span className="truncate">{it.label}</span>
            <span className={ghostCls}>{it.hint}</span>
          </button>
        ))}
        {!items.length && <p className="px-2 py-3 text-sm text-faint">Nothing matches.</p>}
      </div>
    </div>
  );
}
