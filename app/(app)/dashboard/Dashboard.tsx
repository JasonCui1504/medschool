"use client";

import Link from "next/link";
import type { DashData } from "@/lib/dashboard";
import { label, SCHOOL_STATUSES, SCHOOL_TIERS } from "@/lib/lists";
import { nextDate, TIER_COLOR } from "@/lib/school-view";
import { fmtHours, niceDate, relDays, shortDate } from "@/lib/time";
import { openCapture, useApp } from "../../components/AppConfig";
import HoursStrip from "../../components/HoursStrip";
import TimelineRow from "../../components/TimelineRow";
import { ghostCls } from "../../ui";

function Section({ title, href, action, children, className = "" }: { title: string; href: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex min-h-0 flex-col rounded-lg border border-line bg-surface ${className}`}>
      <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <Link href={href} className="text-[11px] uppercase tracking-widest text-faint hover:text-prose">
          {title} →
        </Link>
        {action}
      </header>
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">{children}</div>
    </section>
  );
}

/** Desktop: Timeline, Schools and Hours side by side. Phone: big log buttons and what's coming up. */
export default function Dashboard({ data }: { data: DashData }) {
  return (
    <>
      <div className="hidden md:block">
        <Desktop data={data} />
      </div>
      <div className="md:hidden">
        <PhoneHome data={data} />
      </div>
    </>
  );
}

function Desktop({ data }: { data: DashData }) {
  const { features } = useApp();
  const showSchools = features.schools;
  return (
    <main className="mx-auto flex w-full max-w-[90rem] flex-col px-4 pt-5 pb-6 sm:px-6 lg:h-[calc(100dvh-4rem)]">
      <p className="mb-4 text-sm text-faint">{niceDate(data.today, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
      <div className={`grid min-h-0 flex-1 gap-4 ${showSchools ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
        <Section
          title="Timeline"
          href="/timeline"
          action={
            <button className={ghostCls} onClick={() => openCapture("deadline")}>
              + Deadline
            </button>
          }
        >
          <TimelineList data={data} />
        </Section>
        {showSchools && (
          <Section title="Schools" href="/schools">
            <SchoolsList data={data} />
          </Section>
        )}
        <Section
          title="Hours"
          href="/experiences"
          action={
            <button className={ghostCls} onClick={() => openCapture("hours")}>
              + Log hours
            </button>
          }
        >
          <HoursList data={data} />
        </Section>
      </div>
    </main>
  );
}

function TimelineList({ data, limit }: { data: DashData; limit?: number }) {
  const items = limit ? data.timeline.slice(0, limit) : data.timeline;
  if (!items.length) return <p className="text-sm text-faint">Nothing due in the next 60 days.</p>;
  const overdue = items.filter((i) => i.urgency === "overdue");
  const rest = items.filter((i) => i.urgency !== "overdue");
  return (
    <div>
      {overdue.length > 0 && (
        <div className="mb-3">
          <p className="mb-0.5 text-[11px] text-danger">Overdue</p>
          {overdue.map((i) => (
            <TimelineRow key={i.id} item={i} today={data.today} compact />
          ))}
        </div>
      )}
      {rest.map((i) => (
        <TimelineRow key={i.id} item={i} today={data.today} compact />
      ))}
    </div>
  );
}

function SchoolsList({ data }: { data: DashData }) {
  if (!data.schools.length)
    return (
      <p className="text-sm text-faint">
        No schools yet.{" "}
        <Link href="/schools" className="text-accent hover:underline">
          Add one
        </Link>
      </p>
    );
  const sorted = [...data.schools].sort((a, b) => Number(b.applying) - Number(a.applying) || (nextDate(a, data.today)?.date ?? "9999").localeCompare(nextDate(b, data.today)?.date ?? "9999") || a.name.localeCompare(b.name));
  return (
    <ul className="space-y-2.5">
      {sorted.map((s) => {
        const next = nextDate(s, data.today);
        return (
          <li key={s.id}>
            <Link href={`/schools/${s.id}`} className="flex items-start gap-2.5">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: TIER_COLOR[s.tier] ?? "var(--line)" }} title={label(SCHOOL_TIERS, s.tier) || "No tier"} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-prose hover:underline">{s.name}</span>
                <span className="block truncate text-xs text-faint">
                  {label(SCHOOL_STATUSES, s.status)}
                  {s.applying && <span className="text-accent"> · applying</span>}
                  {next && (
                    <span className={next.date < data.today ? "text-danger" : ""}>
                      {" "}
                      · {next.label} {shortDate(next.date)} ({relDays(next.date, data.today)})
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function HoursList({ data }: { data: DashData }) {
  return (
    <div className="space-y-5">
      <HoursStrip totals={data.totals} compact />
      {data.experiences.length > 0 && (
        <div>
          <p className="mb-1 text-[11px] uppercase tracking-widest text-faint">Active experiences</p>
          <ul>
            {data.experiences.map((e) => (
              <li key={e.id} className="flex items-center gap-2 py-1 text-sm">
                <Link href={`/experiences/${e.id}`} className="min-w-0 flex-1 truncate text-subtle hover:text-prose">
                  {e.title}
                </Link>
                <span className="text-xs text-faint">{e.last_logged ? relDays(e.last_logged, data.today) : "never logged"}</span>
                <span className="w-14 text-right text-prose">{fmtHours(e.total_hours)} h</span>
                <button className="text-xs text-accent hover:underline" onClick={() => openCapture("hours", { experience_id: e.id })}>
                  Log
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Phone home: big buttons for the things you log, then what's coming up. */
function PhoneHome({ data }: { data: DashData }) {
  const { features } = useApp();
  const buttons = [
    features.experiences && { label: "Log hours", sub: "Clinical, shadowing, volunteering…", icon: "◷", run: () => openCapture("hours") },
    features.workshop && { label: "Workshop idea", sub: "A moment, idea or reflection", icon: "✎", run: () => openCapture("note", { kind: "idea" }) },
    features.programs && { label: "Program progress", sub: "Tick off a step, update status", icon: "✓", run: () => openCapture("program") },
  ].filter((b): b is { label: string; sub: string; icon: string; run: () => void } => !!b);
  const totalHours = data.totals.reduce((s, t) => s + t.hours, 0);

  return (
    <main className="space-y-5 px-4 pt-4">
      <div className="space-y-3">
        {buttons.map((b) => (
          <button key={b.label} onClick={b.run} className="flex w-full items-center gap-4 rounded-xl border border-line bg-surface px-4 py-4 text-left active:bg-lift">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-dim text-xl text-prose">{b.icon}</span>
            <span>
              <span className="block text-base text-prose">{b.label}</span>
              <span className="block text-xs text-faint">{b.sub}</span>
            </span>
          </button>
        ))}
        {features.experiences && (
          <Link href="/experiences/new" className="block text-center text-sm text-faint">
            + Add a new experience
          </Link>
        )}
      </div>

      <section className="rounded-lg border border-line bg-surface px-4 py-3">
        <div className="mb-1 flex items-baseline justify-between">
          <Link href="/timeline" className="text-[11px] uppercase tracking-widest text-faint">
            Coming up →
          </Link>
          {features.experiences && <span className="text-xs text-faint">{fmtHours(totalHours)} h logged</span>}
        </div>
        <TimelineList data={data} limit={6} />
      </section>
    </main>
  );
}
