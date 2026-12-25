"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Milestone, PathData, Status, Track } from "@/lib/path";
import { fmtHours, niceDate, shortDate } from "@/lib/time";
import type { HoursGoal, PathPlan, Settings } from "@/lib/types";
import Bar from "../../components/Bar";
import TimelineRow from "../../components/TimelineRow";
import { api, btnCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, panelCls, quietBtnCls } from "../../ui";

const STATUS: Record<Status, { label: string; cls: string; bar: string }> = {
  done: { label: "Done", cls: "border-accent text-accent", bar: "var(--accent)" },
  on_track: { label: "On track", cls: "border-accent text-accent", bar: "var(--accent)" },
  behind: { label: "Behind", cls: "border-danger text-danger", bar: "var(--danger)" },
  todo: { label: "Not started", cls: "border-line text-faint", bar: "var(--faint)" },
};

/** "summer 2028" for a June date, otherwise "Jun 2028". */
function season(iso: string) {
  const m = Number(iso.slice(5, 7));
  const y = iso.slice(0, 4);
  return m >= 5 && m <= 8 ? `summer ${y}` : niceDate(iso, { month: "short", year: "numeric" });
}

export default function PathClient({ data, settings }: { data: PathData; settings: Settings }) {
  const behind = data.tracks.filter((t) => t.status === "behind");
  const todo = data.tracks.filter((t) => t.status === "todo");
  const verdict = behind.length
    ? { text: `Behind on ${behind.length} of ${data.tracks.length}`, cls: "text-danger", detail: behind.map((t) => t.title).join(", ") }
    : todo.length
      ? { text: `On track so far`, cls: "text-accent", detail: `Not started yet: ${todo.map((t) => t.title).join(", ")}` }
      : { text: `On track for ${season(data.submit)}`, cls: "text-accent", detail: "Everything is on pace." };

  const roadmap = data.tracks
    .flatMap((t) => t.milestones.map((m) => ({ ...m, track: t.title })))
    .concat([{ label: "Submit primary application", date: data.submit, met: data.today >= data.submit, track: "AMCAS" }])
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <section className={`${panelCls} flex flex-wrap items-end justify-between gap-4`}>
        <div>
          <p className={labelCls}>Applying {season(data.submit)}</p>
          <p className={`mt-1 text-2xl font-medium ${verdict.cls}`}>{verdict.text}</p>
          <p className="mt-1 text-sm text-subtle">{verdict.detail}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-medium text-prose">{data.weeksLeft}</p>
          <p className="text-xs text-faint">
            weeks to {niceDate(data.submit)}
            {data.submitIsDefault && " (default)"}
          </p>
          <a href="#targets" className={ghostCls}>
            Change targets
          </a>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.tracks.map((t) => (
          <TrackCard
            key={t.key}
            t={t}
            extra={
              t.key === "stories" && data.missingCompetencies.length
                ? `Missing: ${data.missingCompetencies.slice(0, 3).join(", ")}${data.missingCompetencies.length > 3 ? ` and ${data.missingCompetencies.length - 3} more` : ""}`
                : null
            }
          />
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panelCls}>
          <h2 className={`${labelCls} mb-3`}>Roadmap</h2>
          <ol className="space-y-1">
            {roadmap.map((m, i) => (
              <RoadmapRow key={i} m={m} today={data.today} />
            ))}
          </ol>
        </section>
        <section className={panelCls}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className={labelCls}>Next 60 days</h2>
            <Link href="/timeline" className={ghostCls}>
              Timeline →
            </Link>
          </div>
          {data.upcoming.length ? (
            data.upcoming.slice(0, 10).map((it) => <TimelineRow key={it.id} item={it} today={data.today} />)
          ) : (
            <p className="text-sm text-faint">Nothing due.</p>
          )}
        </section>
      </div>

      <McatPanel settings={settings} study={data.study} />
      <Targets settings={settings} submit={data.submit} />
    </div>
  );
}

function TrackCard({ t, extra }: { t: Track; extra: string | null }) {
  const s = STATUS[t.status];
  return (
    <section className="flex flex-col rounded-lg border border-line bg-surface p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Link href={t.href} className="text-[11px] uppercase tracking-widest text-faint hover:text-prose">
          {t.title} →
        </Link>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] ${s.cls}`}>{s.label}</span>
      </div>
      <p className="text-xl font-medium text-prose">{t.headline}</p>
      <p className="mb-2 text-xs text-faint">{t.sub}</p>
      {t.progress !== null && <Bar value={t.progress} color={s.bar} />}
      {(t.lines.length > 0 || extra) && (
        <ul className="mt-2 space-y-0.5 text-xs text-subtle">
          {t.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
          {extra && <li className="text-faint">{extra}</li>}
        </ul>
      )}
      <p className="mt-auto pt-3 text-sm text-prose">{t.next}</p>
    </section>
  );
}

function RoadmapRow({ m, today }: { m: Milestone & { track: string }; today: string }) {
  const late = !m.met && m.date < today;
  return (
    <li className="flex items-center gap-2.5 py-1 text-sm">
      <span className={`w-4 text-center ${m.met ? "text-accent" : late ? "text-danger" : "text-faint"}`}>{m.met ? "✓" : late ? "!" : "○"}</span>
      <span className={`w-20 shrink-0 text-xs ${late ? "text-danger" : "text-faint"}`}>{niceDate(m.date, { month: "short", year: "numeric" })}</span>
      <span className={`min-w-0 flex-1 truncate ${m.met ? "text-faint line-through" : "text-prose"}`}>{m.label}</span>
      <span className="shrink-0 text-[11px] text-faint">{m.track}</span>
    </li>
  );
}

function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function save(patch: Record<string, unknown>, ok = "Saved.") {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ rejected: string[] }>("settings", "PATCH", patch);
      setMsg(r.rejected.length ? `Couldn't save: ${r.rejected.join(", ")}` : ok);
      router.refresh();
      return !r.rejected.length;
    } catch (e) {
      setMsg(errMsg(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, msg, save };
}

function McatPanel({ settings, study }: { settings: Settings; study: PathData["study"] }) {
  const linked = study?.summary ?? null;
  const fromStudy = { date: !!linked?.examDate, exams: !!linked?.exams.length };
  const plan = settings.path;
  const { busy, msg, save } = useSave();
  const [date, setDate] = useState(settings.mcat_date ?? "");
  const [score, setScore] = useState(plan.mcat_score?.toString() ?? "");
  const [p, setP] = useState({ date: "", score: "", label: "" });
  const setPath = (next: Partial<PathPlan>) => ({ path: { ...plan, ...next } });

  return (
    <section id="mcat" className={`${panelCls} scroll-mt-20`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className={labelCls}>MCAT</h2>
        {study &&
          (study.ok ? (
            <a href={study.url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:text-prose">
              Linked to Study ↗
            </a>
          ) : (
            <span className="text-xs text-warn">Couldn&apos;t reach Study right now, so this shows what&apos;s typed here.</span>
          ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        {fromStudy.date ? (
          <div className="flex flex-col gap-1 text-xs text-faint">
            Test date (from Study)
            <span className="py-1.5 text-sm text-prose">{niceDate(linked!.examDate)}</span>
          </div>
        ) : (
          <label className="flex flex-col gap-1 text-xs text-faint">
            Test date
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        )}
        <label className="flex flex-col gap-1 text-xs text-faint">
          Real score (once it&apos;s back)
          <input type="number" min={472} max={528} className={`${inputCls} w-28`} value={score} onChange={(e) => setScore(e.target.value)} placeholder="—" />
        </label>
        <button
          className={btnCls}
          disabled={busy}
          onClick={() => save({ ...(fromStudy.date ? {} : { mcat_date: date || null }), ...setPath({ mcat_score: score ? Number(score) : null }) })}
        >
          Save
        </button>
        {msg && <span className="text-xs text-faint">{msg}</span>}
      </div>

      {fromStudy.exams ? (
        <>
          <h3 className="mt-5 mb-2 text-sm text-subtle">Full-lengths (from Study)</h3>
          <ul className="space-y-1">
            {linked!.exams.map((x, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                <span className="w-16 text-xs text-faint">{shortDate(x.date)}</span>
                <span className="w-12 text-prose">{x.total}</span>
                <span className="hidden w-40 text-xs text-faint sm:inline">
                  {x.cp} · {x.cars} · {x.bb} · {x.ps}
                </span>
                <span className="min-w-0 flex-1 truncate text-subtle">{x.name}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">Log new full-lengths in Study; they show up here within a few minutes.</p>
        </>
      ) : (
        <>
          <h3 className="mt-5 mb-2 text-sm text-subtle">Practice tests</h3>
          {plan.mcat_practice.length > 0 && (
            <ul className="mb-3 space-y-1">
              {plan.mcat_practice.map((x, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="w-16 text-xs text-faint">{shortDate(x.date)}</span>
                  <span className="w-12 text-prose">{x.score}</span>
                  <span className="min-w-0 flex-1 truncate text-subtle">{x.label}</span>
                  <button className={dangerCls} onClick={() => save(setPath({ mcat_practice: plan.mcat_practice.filter((_, j) => j !== i) }), "Removed.")}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!p.date || !p.score) return;
              if (
                await save(
                  setPath({ mcat_practice: [...plan.mcat_practice, { date: p.date, score: Number(p.score), label: p.label }] }),
                  "Practice score added.",
                )
              )
                setP({ date: "", score: "", label: "" });
            }}
          >
            <input type="date" className={inputCls} value={p.date} onChange={(e) => setP({ ...p, date: e.target.value })} aria-label="Practice test date" />
            <input
              type="number"
              min={472}
              max={528}
              className={`${inputCls} w-24`}
              value={p.score}
              onChange={(e) => setP({ ...p, score: e.target.value })}
              placeholder="Score"
              aria-label="Practice score"
            />
            <input
              className={`${inputCls} min-w-0 flex-1`}
              value={p.label}
              onChange={(e) => setP({ ...p, label: e.target.value })}
              placeholder="Which test (e.g. AAMC FL 1)"
              aria-label="Which practice test"
            />
            <button className={quietBtnCls} disabled={busy || !p.date || !p.score}>
              Add
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function Targets({ settings, submit }: { settings: Settings; submit: string }) {
  const plan = settings.path;
  const { busy, msg, save } = useSave();
  const clinical = settings.hours_goals.find((g) => g.group === "clinical");
  const [f, setF] = useState({
    submit: settings.submit_target ?? submit,
    clinical: String(clinical?.target_hours ?? 400),
    mcat: plan.mcat_goal?.toString() ?? "",
    stories: String(plan.stories_goal),
    schools: String(plan.schools_goal),
  });
  const field = (key: keyof typeof f, label: string, type = "number", hint?: string) => (
    <label className="flex flex-col gap-1 text-xs text-faint">
      {label}
      <input type={type} className={`${inputCls} ${type === "number" ? "w-28" : ""}`} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
      {hint && <span className="text-[11px]">{hint}</span>}
    </label>
  );

  return (
    <section id="targets" className={`${panelCls} scroll-mt-20`}>
      <h2 className={`${labelCls} mb-3`}>Targets</h2>
      <div className="flex flex-wrap items-start gap-4">
        {field("submit", "Submit primary by", "date", "AMCAS opens in May")}
        {field("mcat", "MCAT goal")}
        {field("clinical", "Clinical hours goal")}
        {field("stories", "Strong stories goal")}
        {field("schools", "Schools on list")}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          className={btnCls}
          disabled={busy}
          onClick={() => {
            const goals: HoursGoal[] = settings.hours_goals.filter((g) => g.group !== "clinical");
            if (Number(f.clinical) > 0)
              goals.push({
                group: "clinical",
                target_hours: Number(f.clinical),
                by_date: clinical?.by_date && clinical.by_date !== settings.submit_target ? clinical.by_date : f.submit || null,
              });
            save({
              submit_target: f.submit || null,
              hours_goals: goals,
              path: {
                ...plan,
                mcat_goal: f.mcat ? Number(f.mcat) : null,
                stories_goal: Number(f.stories) || plan.stories_goal,
                schools_goal: Number(f.schools) || plan.schools_goal,
              },
            });
          }}
        >
          Save targets
        </button>
        {msg && <span className="text-xs text-faint">{msg}</span>}
        <span className="text-xs text-faint">
          Clinical goal is due at your submit date
          {clinical?.by_date && clinical.by_date !== settings.submit_target
            ? ` (yours: ${fmtHours(clinical.target_hours)} h by ${niceDate(clinical.by_date)}, set in Settings)`
            : ""}
          .
        </span>
      </div>
    </section>
  );
}
