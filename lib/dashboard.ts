import "server-only";
import { groupTotals, listExperiences, listNotes, listPrograms } from "./data";
import { FINAL_PROGRAM_STATUSES } from "./lists";
import { promptIndexFor } from "./prompts";
import { addDays, daysBetween } from "./time";
import { timelineItems } from "./timeline";
import type { GroupTotal, Note, ProgramRow, Settings, TimelineItem } from "./types";

export type DashData = {
  today: string;
  /** Overdue, everything in the next 90 days, and every countdown target. */
  upcoming: TimelineItem[];
  totals: GroupTotal[];
  notes: Note[];
  programs: ProgramRow[];
  /** Active experiences with no hours logged in 14+ days. */
  stale: { id: number; title: string; days: number | null }[];
  promptIndex: number;
  layout: unknown;
  phoneBoxes: string[];
  locked: boolean;
};

export async function dashboardData(settings: Settings, today: string): Promise<DashData> {
  const [upcoming, totals, notes, programs, experiences] = await Promise.all([
    timelineItems(settings, today, { from: today }),
    groupTotals(settings.categories, settings.hours_goals, today),
    listNotes(5),
    listPrograms(),
    listExperiences(today),
  ]);
  const stale = experiences
    .filter((e) => e.status === "active")
    .map((e) => ({ id: e.id, title: e.title, days: e.last_logged ? daysBetween(e.last_logged, today) : null, started: e.start_date }))
    .filter((e) => (e.days === null ? !e.started || daysBetween(e.started, today) >= 14 : e.days >= 14))
    .map(({ id, title, days }) => ({ id, title, days }));
  // The next 90 days, plus countdown targets however far away they are.
  const horizon = addDays(today, 90);
  return {
    today,
    upcoming: upcoming.filter((i) => i.date <= horizon || i.source === "countdown"),
    totals,
    notes,
    programs: programs.filter((p) => !FINAL_PROGRAM_STATUSES.includes(p.status)),
    stale,
    promptIndex: promptIndexFor(today),
    layout: settings.grid_layout,
    phoneBoxes: settings.phone_boxes,
    locked: settings.lock_layout,
  };
}
