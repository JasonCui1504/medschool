"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { INTERVIEW_FORMATS, label, OOS_FRIENDLINESS, SCHOOL_DEGREES, SCHOOL_OWNERSHIP, SCHOOL_STATUSES, SCHOOL_TIERS } from "@/lib/lists";
import { money, nextDate } from "@/lib/school-view";
import { daysBetween, niceDate, relDays } from "@/lib/time";
import type { School } from "@/lib/types";
import { api, btnCls, chipCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, panelCls, quietBtnCls } from "../../../ui";

const DATES: { key: keyof School; label: string }[] = [
  { key: "primary_deadline", label: "Primary (AMCAS/AACOMAS) deadline" },
  { key: "primary_submitted_on", label: "Primary submitted / verified" },
  { key: "secondary_received_on", label: "Secondary received" },
  { key: "secondary_due", label: "Secondary due (your target or theirs)" },
  { key: "secondary_submitted_on", label: "Secondary submitted" },
  { key: "interview_date", label: "Interview date" },
  { key: "decision_date", label: "Decision expected" },
];

export default function SchoolDetail({ school, today, startEditing }: { school: School; today: string; startEditing: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(startEditing);

  async function patch(b: Partial<School> & { archived?: boolean }) {
    await api(`schools/${school.id}`, "PATCH", b);
    router.refresh();
  }
  async function destroy() {
    if (!confirm(`Delete “${school.name}” and all its notes for good? Archive keeps it instead.`)) return;
    await api(`schools/${school.id}`, "DELETE");
    router.push("/schools");
    router.refresh();
  }

  const next = nextDate(school, today);
  const secondaryOpen = school.secondary_received_on && !school.secondary_submitted_on ? daysBetween(school.secondary_received_on, today) : null;

  return (
    <div className="space-y-6">
      {/* Quick controls: status, tier, applying */}
      <section className={`${panelCls} flex flex-wrap items-center gap-3`}>
        <select value={school.status} onChange={(e) => patch({ status: e.target.value })} className={`${inputCls} py-1`} aria-label="Status">
          {SCHOOL_STATUSES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <div className="flex gap-1.5">
          {SCHOOL_TIERS.map((t) => (
            <button key={t.key} className={chipCls(school.tier === t.key)} onClick={() => patch({ tier: school.tier === t.key ? "" : t.key })}>
              {t.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input type="checkbox" checked={school.applying} onChange={(e) => patch({ applying: e.target.checked })} className="accent-[var(--accent)]" />
          On my application list
        </label>
        <span className="ml-auto flex gap-4 text-sm">
          {school.url && (
            <a href={school.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Website ↗
            </a>
          )}
          {school.portal_url && (
            <a href={school.portal_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              Portal ↗
            </a>
          )}
        </span>
        {(next || secondaryOpen !== null) && (
          <p className="w-full text-xs text-faint">
            {next && (
              <span className={next.date < today ? "text-danger" : ""}>
                Next: {next.label} · {niceDate(next.date)} ({relDays(next.date, today)})
              </span>
            )}
            {secondaryOpen !== null && <span className={`ml-4 ${secondaryOpen > 14 ? "text-warn" : ""}`}>Secondary open {secondaryOpen} days</span>}
          </p>
        )}
      </section>

      {editing ? <SchoolForm school={school} onDone={() => setEditing(false)} /> : <SchoolFacts school={school} onEdit={() => setEditing(true)} />}

      <Notes school={school} />

      <div className="flex gap-4 border-t border-line pt-4">
        <button className={ghostCls} onClick={() => patch({ archived: !school.archived_at })}>
          {school.archived_at ? "Unarchive" : "Archive"}
        </button>
        <button className={dangerCls} onClick={destroy}>
          Delete for good
        </button>
      </div>
    </div>
  );
}

/** Read-only view, grouped. Empty fields and empty groups are hidden. */
function SchoolFacts({ school: s, onEdit }: { school: School; onEdit: () => void }) {
  const groups: { title: string; rows: [string, string][] ; long?: [string, string][] }[] = [
    {
      title: "Basics",
      rows: [
        ["Degree", label(SCHOOL_DEGREES, s.degree)],
        ["Type", label(SCHOOL_OWNERSHIP, s.ownership)],
        ["Location", [s.city, s.state].filter(Boolean).join(", ")],
        ["Class size", s.class_size?.toString() ?? ""],
      ],
    },
    {
      title: "Admissions",
      rows: [
        ["Median GPA", s.median_gpa?.toString() ?? ""],
        ["Median MCAT", s.median_mcat?.toString() ?? ""],
        ["Acceptance rate", s.acceptance_rate !== null ? `${s.acceptance_rate}%` : ""],
        ["In-state matriculants", s.in_state_pct !== null ? `${s.in_state_pct}%` : ""],
        ["Out-of-state", label(OOS_FRIENDLINESS, s.oos_friendly)],
      ],
    },
    {
      title: "Costs",
      rows: [
        ["Tuition (in-state)", money(s.tuition_in_state)],
        ["Tuition (out-of-state)", money(s.tuition_out_state)],
        ["Cost of attendance / yr", money(s.cost_of_attendance)],
        ["Secondary fee", money(s.secondary_fee)],
      ],
    },
    {
      title: "Requirements & interview",
      rows: [
        ["Situational test", [s.casper && "CASPer", s.preview && "PREview"].filter(Boolean).join(", ")],
        ["Interview format", label(INTERVIEW_FORMATS, s.interview_format)],
        ["Grading", s.grading],
      ],
      long: [
        ["Letters required", s.letters_required],
        ["Prerequisites", s.prereqs],
        ["Curriculum", s.curriculum],
      ],
    },
    {
      title: "Fit",
      rows: [],
      long: [
        ["Mission", s.mission],
        ["Why this school", s.why_us],
        ["Pros", s.pros],
        ["Cons", s.cons],
        ["Contacts", s.contacts],
      ],
    },
    { title: "Dates", rows: DATES.map((d) => [d.label, s[d.key] ? niceDate(s[d.key] as string) : ""]) },
  ];
  const visible = groups
    .map((g) => ({ ...g, rows: g.rows.filter(([, v]) => v), long: (g.long ?? []).filter(([, v]) => v) }))
    .filter((g) => g.rows.length || g.long.length);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className={labelCls}>Details</h2>
        <button className={quietBtnCls} onClick={onEdit}>
          Edit details
        </button>
      </div>
      {visible.length <= 1 && visible.every((g) => g.title === "Basics") ? (
        <div className="rounded-lg border border-dashed border-line px-5 py-8 text-center">
          <p className="mb-3 text-sm text-subtle">No details yet: add medians, costs, requirements, dates and why it fits you.</p>
          <button className={btnCls} onClick={onEdit}>
            Fill in details
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map((g) => (
            <div key={g.title} className={`${panelCls} ${g.long.length ? "sm:col-span-2" : ""}`}>
              <p className={`${labelCls} mb-2`}>{g.title}</p>
              {g.rows.length > 0 && (
                <dl className="space-y-1.5">
                  {g.rows.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 text-sm">
                      <dt className="text-faint">{k}</dt>
                      <dd className="text-right text-prose">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {g.long.map(([k, v]) => (
                <div key={k} className="mt-3">
                  <p className="text-xs text-faint">{k}</p>
                  <p className="whitespace-pre-wrap text-sm text-subtle">{v}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function SchoolForm({ school, onDone }: { school: School; onDone: () => void }) {
  const router = useRouter();
  const [d, setD] = useState<School>(school);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof School>(k: K, v: School[K]) => setD((x) => ({ ...x, [k]: v }));
  const inp = `${inputCls} w-full`;

  const text = (k: keyof School, lbl: string, placeholder = "") => (
    <label className="flex flex-col gap-1">
      <span className={labelCls}>{lbl}</span>
      <input value={(d[k] as string) ?? ""} onChange={(e) => set(k, e.target.value as never)} placeholder={placeholder} className={inp} />
    </label>
  );
  const number = (k: keyof School, lbl: string, step = "1", placeholder = "") => (
    <label className="flex flex-col gap-1">
      <span className={labelCls}>{lbl}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min="0"
        value={(d[k] as number | null) ?? ""}
        onChange={(e) => set(k, (e.target.value === "" ? null : Number(e.target.value)) as never)}
        placeholder={placeholder}
        className={inp}
      />
    </label>
  );
  const select = (k: keyof School, lbl: string, opts: readonly { key: string; label: string }[], blank: string | null = "—") => (
    <label className="flex flex-col gap-1">
      <span className={labelCls}>{lbl}</span>
      <select value={(d[k] as string) ?? ""} onChange={(e) => set(k, e.target.value as never)} className={inp}>
        {blank !== null && <option value="">{blank}</option>}
        {opts.map((o) => (
          <option key={o.key} value={o.key}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const area = (k: keyof School, lbl: string, placeholder = "", rows = 3) => (
    <label className="flex flex-col gap-1 sm:col-span-2">
      <span className={labelCls}>{lbl}</span>
      <textarea rows={rows} value={(d[k] as string) ?? ""} onChange={(e) => set(k, e.target.value as never)} placeholder={placeholder} className={inp} />
    </label>
  );
  const group = (title: string, children: React.ReactNode, cols = "sm:grid-cols-2") => (
    <fieldset className={panelCls}>
      <legend className={`${labelCls} px-1`}>{title}</legend>
      <div className={`grid gap-4 ${cols}`}>{children}</div>
    </fieldset>
  );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      // Notes, status, tier and "applying" are saved by their own controls above; leave them
      // out so an open edit form can't overwrite a change made there.
      const skip = new Set(["notes", "status", "tier", "applying", "id", "archived_at", "updated_at"]);
      const rest = Object.fromEntries(Object.entries(d).filter(([k]) => !skip.has(k)));
      await api(`schools/${school.id}`, "PATCH", rest);
      router.replace(`/schools/${school.id}`);
      router.refresh();
      onDone();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {group(
        "Basics",
        <>
          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className={labelCls}>Name</span>
            <input required value={d.name} onChange={(e) => set("name", e.target.value)} className={inp} />
          </label>
          {text("city", "City")}
          {text("state", "State")}
          {select("degree", "Degree", SCHOOL_DEGREES, null)}
          {select("ownership", "Public / private", SCHOOL_OWNERSHIP)}
          {number("class_size", "Class size")}
          <span />
          {text("url", "Admissions website", "https://")}
          {text("portal_url", "Applicant portal", "https://")}
        </>,
        "sm:grid-cols-3"
      )}
      {group(
        "Admissions",
        <>
          {number("median_gpa", "Median GPA", "0.01", "3.80")}
          {number("median_mcat", "Median MCAT", "1", "515")}
          {number("acceptance_rate", "Acceptance rate (%)", "0.1")}
          {number("in_state_pct", "In-state matriculants (%)", "1")}
          {select("oos_friendly", "Out-of-state applicants", OOS_FRIENDLINESS)}
        </>,
        "sm:grid-cols-3"
      )}
      {group(
        "Costs",
        <>
          {number("tuition_in_state", "Tuition, in-state ($/yr)")}
          {number("tuition_out_state", "Tuition, out-of-state ($/yr)")}
          {number("cost_of_attendance", "Total cost of attendance ($/yr)")}
          {number("secondary_fee", "Secondary fee ($)")}
        </>,
        "sm:grid-cols-4"
      )}
      {group(
        "Requirements & interview",
        <>
          <div className="flex items-end gap-5 pb-1.5">
            <label className="flex items-center gap-2 text-sm text-subtle">
              <input type="checkbox" checked={d.casper} onChange={(e) => set("casper", e.target.checked)} className="accent-[var(--accent)]" />
              CASPer
            </label>
            <label className="flex items-center gap-2 text-sm text-subtle">
              <input type="checkbox" checked={d.preview} onChange={(e) => set("preview", e.target.checked)} className="accent-[var(--accent)]" />
              PREview
            </label>
          </div>
          {select("interview_format", "Interview format", INTERVIEW_FORMATS)}
          {text("grading", "Grading (pre-clinical)", "Pass/fail")}
          {area("letters_required", "Letters required", "e.g. 2 science faculty, 1 non-science, or a committee letter", 2)}
          {area("prereqs", "Prerequisites / course requirements", "", 2)}
          {area("curriculum", "Curriculum", "e.g. 18-month pre-clerkship, early clinical exposure, systems-based", 2)}
        </>
      )}
      {group(
        "Fit",
        <>
          {area("mission", "Mission", "Their mission statement or focus (primary care, research, rural, underserved…)")}
          {area("why_us", "Why this school (for you)", "Specific programs, people, community ties, what you'd add")}
          {area("pros", "Pros", "", 2)}
          {area("cons", "Cons", "", 2)}
          {area("contacts", "Contacts", "Admissions officers, students or alumni you've talked to", 2)}
        </>
      )}
      {group(
        "Dates",
        <>
          {DATES.map((x) => (
            <label key={x.key} className="flex flex-col gap-1">
              <span className={labelCls}>{x.label}</span>
              <input type="date" value={(d[x.key] as string) ?? ""} onChange={(e) => set(x.key, (e.target.value || null) as never)} className={inp} />
            </label>
          ))}
        </>,
        "sm:grid-cols-3"
      )}
      <p className="text-xs text-faint">Deadlines, secondary due dates, interviews and decision dates show on the Timeline and the dashboard.</p>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button className={btnCls} disabled={busy || !d.name.trim()}>
          {busy ? "Saving…" : "Save details"}
        </button>
        <button
          type="button"
          className={quietBtnCls}
          onClick={() => {
            router.replace(`/schools/${school.id}`);
            onDone();
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/** General notes: one big textarea that saves as you go. */
function Notes({ school }: { school: School }) {
  const [notes, setNotes] = useState(school.notes);
  const [state, setState] = useState<"saved" | "dirty" | "saving" | "error">("saved");
  async function save() {
    if (state !== "dirty") return;
    setState("saving");
    try {
      await api(`schools/${school.id}`, "PATCH", { notes });
      setState("saved");
    } catch {
      setState("error");
    }
  }
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className={labelCls}>Notes</h2>
        <span className={`text-[11px] ${state === "error" ? "text-danger" : "text-faint"}`}>
          {state === "saved" ? "Saved" : state === "saving" ? "Saving…" : state === "error" ? "Couldn't save — try again" : "Saves when you click away"}
        </span>
      </div>
      <textarea
        rows={10}
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setState("dirty");
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "s") {
            e.preventDefault();
            save();
          }
        }}
        placeholder="Anything about this school: info session notes, what students said, secondary prompts, financial aid, questions to ask at the interview…"
        className={`${inputCls} w-full leading-relaxed`}
      />
    </section>
  );
}
