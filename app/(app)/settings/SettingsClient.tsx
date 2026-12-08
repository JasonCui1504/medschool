"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BOX_VIEWS, boxLabel, DEFAULT_LAYOUT } from "@/lib/boxes";
import { FEATURES } from "@/lib/features";
import { GROUPS, type Category } from "@/lib/lists";
import type { Countdown, HoursGoal, Settings } from "@/lib/types";
import { api, btnCls, dangerCls, errMsg, ghostCls, inputCls, labelCls, panelCls, quietBtnCls } from "../../ui";

function Section({ id, title, desc, children }: { id: string; title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${panelCls} scroll-mt-24`}>
      <h2 className="text-base font-medium text-prose">{title}</h2>
      {desc && <p className="mb-4 mt-0.5 text-sm text-faint">{desc}</p>}
      {!desc && <div className="mb-4" />}
      {children}
    </section>
  );
}

function useSaver() {
  const router = useRouter();
  const [status, setStatus] = useState<Record<string, string>>({});
  async function save(key: string, patch: Partial<Settings>) {
    setStatus((s) => ({ ...s, [key]: "Saving…" }));
    try {
      const r = await api<{ rejected: string[] }>("settings", "PATCH", patch);
      setStatus((s) => ({ ...s, [key]: r.rejected.length ? `Couldn't save: ${r.rejected.join(", ")}` : "Saved" }));
      router.refresh();
    } catch (err) {
      setStatus((s) => ({ ...s, [key]: errMsg(err) }));
    }
  }
  const note = (key: string) => status[key] && <span className={`text-xs ${status[key] === "Saved" ? "text-accent" : "text-faint"}`}>{status[key]}</span>;
  return { save, note };
}

export default function SettingsClient({ settings }: { settings: Settings }) {
  const { save, note } = useSaver();
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-3 text-xs text-faint">
        {["Goals", "Features", "Dashboard", "Lists", "Data", "Account"].map((s) => (
          <a key={s} href={`#${s.toLowerCase()}`} className="hover:text-prose">
            {s}
          </a>
        ))}
      </nav>
      <Goals settings={settings} save={save} note={note} />
      <FeaturesSection settings={settings} save={save} note={note} />
      <DashboardSection settings={settings} save={save} note={note} />
      <Lists settings={settings} save={save} note={note} />
      <Data />
      <Account settings={settings} save={save} note={note} />
    </div>
  );
}

type SP = { settings: Settings; save: (key: string, patch: Partial<Settings>) => Promise<void>; note: (key: string) => React.ReactNode };

function Goals({ settings, save, note }: SP) {
  const [cycle, setCycle] = useState(settings.cycle_year?.toString() ?? "");
  const [submit, setSubmit] = useState(settings.submit_target ?? "");
  const [mcat, setMcat] = useState(settings.mcat_date ?? "");
  const [countdowns, setCountdowns] = useState<Countdown[]>(settings.countdowns);
  const [goals, setGoals] = useState<HoursGoal[]>(settings.hours_goals);
  const unused = GROUPS.filter((g) => !goals.some((x) => x.group === g.key));
  return (
    <Section id="goals" title="Goals" desc="Your application cycle, the dates that drive the countdowns, and hours targets per group.">
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className={labelCls}>AMCAS cycle year</span>
          <input type="number" min="2025" max="2040" value={cycle} onChange={(e) => setCycle(e.target.value)} placeholder="2028" className={inputCls} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Submit primary by</span>
          <input type="date" value={submit} onChange={(e) => setSubmit(e.target.value)} className={inputCls} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>MCAT date</span>
          <input type="date" value={mcat} onChange={(e) => setMcat(e.target.value)} className={inputCls} />
        </label>
      </div>

      <p className={`${labelCls} mb-2`}>Other countdowns</p>
      <div className="mb-5 space-y-2">
        {countdowns.map((c, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <input value={c.label} onChange={(e) => setCountdowns(countdowns.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} placeholder="HES application" className={`${inputCls} flex-1`} />
            <input type="date" value={c.date} onChange={(e) => setCountdowns(countdowns.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} className={inputCls} />
            <button className={dangerCls} onClick={() => setCountdowns(countdowns.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        ))}
        <button className={ghostCls} onClick={() => setCountdowns([...countdowns, { label: "", date: "" }])}>
          + Add countdown
        </button>
      </div>

      <p className={`${labelCls} mb-2`}>Hours goals</p>
      <div className="mb-5 space-y-2">
        {goals.map((g, i) => (
          <div key={g.group} className="flex flex-wrap items-center gap-2">
            <span className="w-52 text-sm text-subtle">{GROUPS.find((x) => x.key === g.group)?.label}</span>
            <input
              type="number"
              min="1"
              value={g.target_hours || ""}
              onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, target_hours: Number(e.target.value) } : x)))}
              className={`${inputCls} w-24`}
              aria-label="Target hours"
            />
            <span className="text-xs text-faint">h by</span>
            <input type="date" value={g.by_date ?? ""} onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, by_date: e.target.value || null } : x)))} className={inputCls} />
            <button className={dangerCls} onClick={() => setGoals(goals.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>
        ))}
        {unused.length > 0 && (
          <select value="" onChange={(e) => e.target.value && setGoals([...goals, { group: e.target.value as HoursGoal["group"], target_hours: 100, by_date: submit || null }])} className={`${inputCls} text-xs`}>
            <option value="">+ Add a goal for…</option>
            {unused.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          className={btnCls}
          onClick={() =>
            save("goals", {
              cycle_year: cycle ? Number(cycle) : null,
              submit_target: submit || null,
              mcat_date: mcat || null,
              countdowns: countdowns.filter((c) => c.label.trim() && c.date),
              hours_goals: goals.filter((g) => g.target_hours > 0),
            })
          }
        >
          Save goals
        </button>
        {note("goals")}
      </div>
    </Section>
  );
}

function FeaturesSection({ settings, save, note }: SP) {
  return (
    <Section id="features" title="Features" desc="Switching one off hides its tab and dashboard boxes. No data is deleted.">
      <div className="space-y-2.5">
        {FEATURES.map((f) => (
          <label key={f.id} className={`flex items-start gap-3 ${f.later ? "opacity-50" : "cursor-pointer"}`}>
            <input
              type="checkbox"
              disabled={f.later}
              checked={settings.features[f.id]}
              onChange={(e) => save("features", { features: { ...settings.features, [f.id]: e.target.checked } })}
              className="mt-1 accent-[var(--accent)]"
            />
            <span>
              <span className="block text-sm text-prose">
                {f.label}
                {f.later && <span className="ml-2 text-[11px] text-faint">coming in a later phase</span>}
              </span>
              <span className="block text-xs text-faint">{f.desc}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-3">{note("features")}</div>
    </Section>
  );
}

function DashboardSection({ settings, save, note }: SP) {
  const [phone, setPhone] = useState<string[]>(settings.phone_boxes);
  const move = (i: number, d: number) => {
    const next = [...phone];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setPhone(next);
    save("dash", { phone_boxes: next });
  };
  return (
    <Section id="dashboard" title="Dashboard" desc="Desktop: drag boxes by their title bar and resize from the edges. Phone: a list of boxes in the order below.">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input type="checkbox" checked={settings.lock_layout} onChange={(e) => save("dash", { lock_layout: e.target.checked })} className="accent-[var(--accent)]" />
          Lock layout
        </label>
        <button className={quietBtnCls} onClick={() => confirm("Reset the desktop dashboard to the default layout?") && save("dash", { grid_layout: DEFAULT_LAYOUT })}>
          Reset desktop layout
        </button>
        {note("dash")}
      </div>
      <p className={`${labelCls} mb-2`}>Phone boxes</p>
      <ul className="mb-2 max-w-sm space-y-1">
        {phone.map((v, i) => (
          <li key={v} className="flex items-center gap-2 rounded border border-line px-3 py-1.5 text-sm text-prose">
            <span className="flex-1">{boxLabel(v)}</span>
            <button className={ghostCls} onClick={() => move(i, -1)} aria-label="Move up">
              ▲
            </button>
            <button className={ghostCls} onClick={() => move(i, 1)} aria-label="Move down">
              ▼
            </button>
            <button
              className={dangerCls}
              onClick={() => {
                const next = phone.filter((x) => x !== v);
                setPhone(next);
                save("dash", { phone_boxes: next });
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      {BOX_VIEWS.some((b) => !phone.includes(b.view)) && (
        <select
          value=""
          onChange={(e) => {
            if (!e.target.value) return;
            const next = [...phone, e.target.value];
            setPhone(next);
            save("dash", { phone_boxes: next });
          }}
          className={`${inputCls} text-xs`}
        >
          <option value="">+ Add a phone box…</option>
          {BOX_VIEWS.filter((b) => !phone.includes(b.view)).map((b) => (
            <option key={b.view} value={b.view}>
              {b.label}
            </option>
          ))}
        </select>
      )}
    </Section>
  );
}

function Lists({ settings, save, note }: SP) {
  const [cats, setCats] = useState<Category[]>(settings.categories);
  const [comp, setComp] = useState(settings.competencies.join("\n"));
  const [themes, setThemes] = useState(settings.themes.join("\n"));
  const [dcats, setDcats] = useState(settings.deadline_categories.join("\n"));
  const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const setCat = (i: number, patch: Partial<Category>) => setCats(cats.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <Section id="lists" title="Lists" desc="Experience categories (seeded with the AMCAS types; check them against the current AMCAS instructions), competencies, themes and deadline categories.">
      <p className={`${labelCls} mb-2`}>Experience categories</p>
      <div className="thin-scroll mb-2 max-h-96 overflow-y-auto rounded border border-line">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-faint">
              <th className="px-2 py-1.5 font-normal">Name</th>
              <th className="px-2 py-1.5 font-normal">Short</th>
              <th className="px-2 py-1.5 font-normal">Group</th>
              <th className="px-2 py-1.5 font-normal">Clinical</th>
              <th className="px-2 py-1.5 font-normal">Color</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {cats.map((c, i) => (
              <tr key={i} className="border-t border-line">
                <td className="px-1 py-1">
                  <input value={c.label} onChange={(e) => setCat(i, { label: e.target.value })} className={`${inputCls} w-full min-w-48 py-1 text-xs`} />
                </td>
                <td className="px-1 py-1">
                  <input value={c.short} onChange={(e) => setCat(i, { short: e.target.value })} className={`${inputCls} w-28 py-1 text-xs`} />
                </td>
                <td className="px-1 py-1">
                  <select value={c.group} onChange={(e) => setCat(i, { group: e.target.value as Category["group"] })} className={`${inputCls} py-1 text-xs`}>
                    {GROUPS.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1 text-center">
                  <input type="checkbox" checked={c.clinical} onChange={(e) => setCat(i, { clinical: e.target.checked })} className="accent-[var(--accent)]" />
                </td>
                <td className="px-1 py-1">
                  <input type="color" value={c.color} onChange={(e) => setCat(i, { color: e.target.value })} className="h-6 w-8 rounded border border-line bg-canvas" />
                </td>
                <td className="px-1 py-1">
                  <button className={dangerCls} onClick={() => confirm(`Remove “${c.label}”? Experiences using it will show as Other until you re-categorize them.`) && setCats(cats.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className={`${ghostCls} mb-5`} onClick={() => setCats([...cats, { key: "", label: "", short: "", clinical: false, color: "#8aa498", group: "other" }])}>
        + Add category
      </button>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Competencies (one per line)</span>
          <textarea rows={10} value={comp} onChange={(e) => setComp(e.target.value)} className={`${inputCls} text-xs`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Themes</span>
          <textarea rows={10} value={themes} onChange={(e) => setThemes(e.target.value)} className={`${inputCls} text-xs`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Deadline categories</span>
          <textarea rows={10} value={dcats} onChange={(e) => setDcats(e.target.value)} className={`${inputCls} text-xs`} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button
          className={btnCls}
          onClick={() =>
            save("lists", {
              categories: cats.filter((c) => c.label.trim()),
              competencies: lines(comp),
              themes: lines(themes).map((t) => t.toLowerCase()),
              deadline_categories: lines(dcats),
            })
          }
        >
          Save lists
        </button>
        {note("lists")}
      </div>
    </Section>
  );
}

function Data() {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function importFile(file: File) {
    setMsg("Importing…");
    try {
      const json = JSON.parse(await file.text());
      const r = await api<{ counts: Record<string, number> }>("import", "POST", json);
      setMsg(`Imported: ${Object.entries(r.counts).map(([k, v]) => `${v} ${k.replace("_", " ")}`).join(", ") || "nothing"}.`);
      router.refresh();
    } catch (err) {
      setMsg(errMsg(err, "That file couldn't be read."));
    }
  }
  return (
    <Section id="data" title="Data" desc="Download everything now and then; nothing should be lost. Import restores an export into an empty database.">
      <div className="flex flex-wrap items-center gap-2">
        <a href="/api/export" className={btnCls}>
          Export everything (JSON)
        </a>
        <a href="/api/export?format=csv&what=experiences" className={quietBtnCls}>
          Experiences CSV
        </a>
        <a href="/api/export?format=csv&what=hours" className={quietBtnCls}>
          Hour log CSV
        </a>
        <label className={`${quietBtnCls} cursor-pointer`}>
          Import JSON…
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </label>
      </div>
      {msg && <p className="mt-3 text-sm text-subtle">{msg}</p>}
    </Section>
  );
}

function Account({ settings, save, note }: SP) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState("");
  const [tz, setTz] = useState(settings.time_zone);
  const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [settings.time_zone];
  async function change(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api("account", "POST", { current, next });
      setMsg("Password changed.");
      setCurrent("");
      setNext("");
    } catch (err) {
      setMsg(errMsg(err));
    }
  }
  return (
    <Section id="account" title="Account">
      <form onSubmit={change} className="mb-5 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className={labelCls}>Current password</span>
          <input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
        </label>
        <label className="flex flex-col gap-1">
          <span className={labelCls}>New password (8+)</span>
          <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
        </label>
        <button className={quietBtnCls} disabled={!current || next.length < 8}>
          Change password
        </button>
        {msg && <span className="text-xs text-subtle">{msg}</span>}
      </form>
      <label className="flex flex-col gap-1">
        <span className={labelCls}>Time zone (follows this browser automatically)</span>
        <span className="flex items-center gap-2">
          <select value={tz} onChange={(e) => setTz(e.target.value)} className={inputCls}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
          <button className={quietBtnCls} onClick={() => save("tz", { time_zone: tz })}>
            Save
          </button>
          {note("tz")}
        </span>
      </label>
    </Section>
  );
}
