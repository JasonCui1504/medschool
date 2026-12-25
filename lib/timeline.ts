import "server-only";
import { all } from "./db";
import { FINAL_PROGRAM_STATUSES, FINAL_SCHOOL_STATUSES } from "./lists";
import { studySummary } from "./study";
import { daysBetween } from "./time";
import type { Settings, TimelineItem, Urgency } from "./types";

// Every dated thing in the app in one shape: free-standing deadlines (and
// cycle-plan items), program checklist items with due dates, program decision
// dates and the countdown targets. The dashboard and the Timeline tab
// all read from here. (Letters join in Phase 2.)

export function urgencyOf(date: string, done: boolean, today: string): Urgency {
  if (done) return "done";
  const d = daysBetween(today, date);
  if (d < 0) return "overdue";
  if (d <= 3) return "soon";
  if (d <= 7) return "week";
  return "later";
}

type Opts = { from?: string | null; to?: string | null; includeDone?: boolean };

export async function timelineItems(settings: Settings, today: string, opts: Opts = {}): Promise<TimelineItem[]> {
  const out: TimelineItem[] = [];
  const add = (it: Omit<TimelineItem, "urgency">) => out.push({ ...it, urgency: urgencyOf(it.date, it.done, today) });

  const deadlines = await all<Record<string, unknown>>(
    `SELECT d.id, d.title, d.date, d.time, d.done_at, d.plan_key, d.category, d.program_id, p.name AS program
     FROM deadlines d LEFT JOIN programs p ON p.id = d.program_id WHERE d.archived_at IS NULL`
  );
  for (const d of deadlines) {
    add({
      id: `deadline:${d.id}`,
      source: d.plan_key ? "plan" : "deadline",
      title: d.program ? `${d.program}: ${d.title}` : String(d.title),
      date: String(d.date),
      time: (d.time as string) || null,
      done: !!d.done_at,
      checkable: true,
      href: d.program_id ? `/programs/${d.program_id}` : `/timeline?edit=${d.id}`,
      category: String(d.category ?? ""),
    });
  }

  const checks = await all<Record<string, unknown>>(
    `SELECT c.id, c.label, c.due_date, c.done_at, p.id AS pid, p.name FROM checklist_items c
     JOIN programs p ON p.id = c.parent_id AND c.parent_type = 'program'
     WHERE c.due_date IS NOT NULL AND p.archived_at IS NULL`
  );
  for (const c of checks) {
    add({ id: `check:${c.id}`, source: "program", title: `${c.name}: ${c.label}`, date: String(c.due_date), done: !!c.done_at, checkable: true, href: `/programs/${c.pid}` });
  }

  const decisions = await all<Record<string, unknown>>("SELECT id, name, decision_date, status FROM programs WHERE decision_date IS NOT NULL AND archived_at IS NULL");
  for (const p of decisions) {
    add({
      id: `decision:${p.id}`,
      source: "program",
      title: `${p.name}: decision expected`,
      date: String(p.decision_date),
      done: FINAL_PROGRAM_STATUSES.includes(String(p.status)) || String(p.status) === "waitlisted",
      checkable: false,
      href: `/programs/${p.id}`,
    });
  }

  if (settings.features.schools) {
    const schools = await all<Record<string, unknown>>(
      `SELECT id, name, status, primary_deadline, primary_submitted_on, secondary_received_on, secondary_due, secondary_submitted_on, interview_date, decision_date
       FROM schools WHERE archived_at IS NULL AND status != 'not_applying'`
    );
    for (const sc of schools) {
      const closed = FINAL_SCHOOL_STATUSES.includes(String(sc.status));
      const base = { source: "school" as const, checkable: false, href: `/schools/${sc.id}` };
      if (sc.primary_deadline)
        add({ ...base, id: `school-primary:${sc.id}`, title: `${sc.name}: primary deadline`, date: String(sc.primary_deadline), done: closed || !!sc.primary_submitted_on });
      if (sc.secondary_due)
        add({ ...base, id: `school-secondary:${sc.id}`, title: `${sc.name}: secondary due`, date: String(sc.secondary_due), done: closed || !!sc.secondary_submitted_on });
      if (sc.interview_date)
        add({ ...base, id: `school-interview:${sc.id}`, title: `${sc.name}: interview`, date: String(sc.interview_date), done: closed || String(sc.interview_date) < today });
      if (sc.decision_date)
        add({ ...base, id: `school-decision:${sc.id}`, title: `${sc.name}: decision expected`, date: String(sc.decision_date), done: closed || String(sc.status) === "waitlisted" });
    }
  }

  if (settings.submit_target) add({ id: "countdown:submit", source: "countdown", title: "Submit primary application (target)", date: settings.submit_target, done: false, checkable: false, href: "/settings#goals" });
  // The MCAT date comes from Study when the link is set up.
  const mcatDate = (await studySummary(today))?.examDate ?? settings.mcat_date;
  if (mcatDate) add({ id: "countdown:mcat", source: "countdown", title: "MCAT", date: mcatDate, done: false, checkable: false, href: "/path#mcat" });
  settings.countdowns.forEach((c, i) => add({ id: `countdown:${i}`, source: "countdown", title: c.label, date: c.date, done: false, checkable: false, href: "/settings#goals" }));

  // Countdown targets that have passed aren't "overdue"; they just drop off.
  const kept = out.filter((it) => {
    if (it.source === "countdown" && it.date < today) return false;
    if (!opts.includeDone && it.done) return false;
    // Overdue items always show, whatever the window.
    if (opts.from && it.date < opts.from && it.urgency !== "overdue") return false;
    if (opts.to && it.date > opts.to) return false;
    return true;
  });
  return kept.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
}
