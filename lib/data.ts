import "server-only";
import { all, one } from "./db";
import { GROUPS, type Category } from "./lists";
import { addDays, daysBetween } from "./time";
import type { School } from "./types";
import type { ChecklistItem, Deadline, Experience, ExperienceRow, GroupTotal, HourLog, HoursGoal, Note, Program, ProgramRow } from "./types";

// Reading rows into the shapes in lib/types.ts. Totals are always computed
// from hour_logs, never stored.

type Row = Record<string, unknown>;

const parseArr = <T>(v: unknown): T[] => {
  try {
    const x = JSON.parse(String(v ?? "[]"));
    return Array.isArray(x) ? x : [];
  } catch {
    return [];
  }
};
const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const s = (v: unknown) => (v === null || v === undefined ? null : String(v));

export function toExperience(r: Row): Experience {
  return {
    ...(r as unknown as Experience),
    id: Number(r.id),
    clinical: !!Number(r.clinical),
    meaningful_candidate: !!Number(r.meaningful_candidate),
    typical_hours_per_week: n(r.typical_hours_per_week),
    links: parseArr(r.links),
    start_date: s(r.start_date),
    end_date: s(r.end_date),
    anticipated_end_date: s(r.anticipated_end_date),
    archived_at: s(r.archived_at),
  };
}

export function toNote(r: Row): Note {
  return {
    id: Number(r.id),
    kind: String(r.kind),
    title: String(r.title ?? ""),
    body: String(r.body ?? ""),
    date: String(r.date),
    experience_id: n(r.experience_id),
    competencies: parseArr(r.competencies),
    themes: parseArr(r.themes),
    uses: parseArr(r.uses),
    strength: String(r.strength),
    pinned: !!Number(r.pinned),
    created_at: String(r.created_at),
  };
}

export function toProgram(r: Row): Program {
  return { ...(r as unknown as Program), id: Number(r.id), priority: Number(r.priority), fee: n(r.fee), decision_date: s(r.decision_date), archived_at: s(r.archived_at) };
}

export function toChecklist(r: Row): ChecklistItem {
  return { ...(r as unknown as ChecklistItem), id: Number(r.id), parent_id: Number(r.parent_id), sort: Number(r.sort), due_date: s(r.due_date), done_at: s(r.done_at) };
}

export function toDeadline(r: Row): Deadline {
  return { ...(r as unknown as Deadline), id: Number(r.id), program_id: n(r.program_id), done_at: s(r.done_at), time: s(r.time) || null, plan_key: s(r.plan_key), remind: parseArr(r.remind) };
}

export function toHourLog(r: Row): HourLog {
  return { id: Number(r.id), experience_id: Number(r.experience_id), date: String(r.date), hours: Number(r.hours), note: String(r.note ?? ""), source: String(r.source) };
}

/** Experiences with totals. Archived ones only when asked. */
export async function listExperiences(today: string, opts: { archived?: boolean } = {}): Promise<ExperienceRow[]> {
  const rows = await all<Row>(
    `SELECT e.*,
       COALESCE((SELECT SUM(hours) FROM hour_logs h WHERE h.experience_id = e.id), 0) AS total_hours,
       COALESCE((SELECT SUM(hours) FROM hour_logs h WHERE h.experience_id = e.id AND h.date > ? AND h.date <= ?), 0) AS hours_30d,
       (SELECT MAX(date) FROM hour_logs h WHERE h.experience_id = e.id) AS last_logged
     FROM experiences e
     WHERE ${opts.archived ? "e.archived_at IS NOT NULL" : "e.archived_at IS NULL"}
     ORDER BY e.title COLLATE NOCASE`,
    [addDays(today, -30), today]
  );
  return rows.map((r) => ({ ...toExperience(r), total_hours: Number(r.total_hours), hours_30d: Number(r.hours_30d), last_logged: s(r.last_logged) }));
}

export async function getExperience(id: number): Promise<Experience | null> {
  const r = await one<Row>("SELECT * FROM experiences WHERE id = ?", [id]);
  return r ? toExperience(r) : null;
}

export async function hourLogs(experienceId: number): Promise<HourLog[]> {
  return (await all<Row>("SELECT * FROM hour_logs WHERE experience_id = ? ORDER BY date DESC, id DESC", [experienceId])).map(toHourLog);
}

/** Hours per group (from every non-archived experience) with goal progress and the weekly pace needed. */
export async function groupTotals(categories: Category[], goals: HoursGoal[], today: string): Promise<GroupTotal[]> {
  const rows = await all<{ category: string; hours: number }>(
    `SELECT e.category, SUM(h.hours) AS hours FROM hour_logs h JOIN experiences e ON e.id = h.experience_id
     WHERE e.archived_at IS NULL GROUP BY e.category`
  );
  const groupOf = (cat: string) => categories.find((c) => c.key === cat)?.group ?? "other";
  const sums: Record<string, number> = {};
  for (const r of rows) sums[groupOf(r.category)] = (sums[groupOf(r.category)] ?? 0) + Number(r.hours);
  return GROUPS.map((g) => {
    const hours = sums[g.key] ?? 0;
    const goal = goals.find((x) => x.group === g.key) ?? null;
    let perWeekNeeded: number | null = null;
    if (goal?.by_date) {
      const left = Math.max(0, goal.target_hours - hours);
      const weeks = daysBetween(today, goal.by_date) / 7;
      perWeekNeeded = left === 0 ? 0 : weeks > 0 ? left / weeks : null;
    }
    return { group: g.key, label: g.label, hours, goal, perWeekNeeded };
  });
}

export async function listNotes(limit = 1000): Promise<Note[]> {
  return (await all<Row>("SELECT * FROM notes WHERE archived_at IS NULL ORDER BY pinned DESC, date DESC, id DESC LIMIT ?", [limit])).map(toNote);
}

export async function checklist(parentType: string, parentId: number): Promise<ChecklistItem[]> {
  return (await all<Row>("SELECT * FROM checklist_items WHERE parent_type = ? AND parent_id = ? ORDER BY sort, id", [parentType, parentId])).map(toChecklist);
}

export async function listPrograms(opts: { archived?: boolean } = {}): Promise<ProgramRow[]> {
  const programs = (await all<Row>(`SELECT * FROM programs WHERE archived_at IS ${opts.archived ? "NOT NULL" : "NULL"} ORDER BY priority, name COLLATE NOCASE`)).map(toProgram);
  const items = (await all<Row>("SELECT * FROM checklist_items WHERE parent_type = 'program' ORDER BY sort, id")).map(toChecklist);
  return programs.map((p) => {
    const mine = items.filter((i) => i.parent_id === p.id);
    const open = mine.filter((i) => !i.done_at);
    const dated = open.filter((i) => i.due_date).sort((a, b) => a.due_date!.localeCompare(b.due_date!));
    return { ...p, done: mine.length - open.length, total: mine.length, next: dated[0] ?? open[0] ?? null };
  });
}

export async function getProgram(id: number): Promise<Program | null> {
  const r = await one<Row>("SELECT * FROM programs WHERE id = ?", [id]);
  return r ? toProgram(r) : null;
}

export async function listDeadlines(): Promise<Deadline[]> {
  return (await all<Row>("SELECT * FROM deadlines WHERE archived_at IS NULL ORDER BY date, time")).map(toDeadline);
}

const SCHOOL_NUMS = ["median_gpa", "median_mcat", "class_size", "acceptance_rate", "in_state_pct", "tuition_in_state", "tuition_out_state", "cost_of_attendance", "secondary_fee"];
const SCHOOL_DATES = ["primary_deadline", "primary_submitted_on", "secondary_received_on", "secondary_due", "secondary_submitted_on", "interview_date", "decision_date", "archived_at"];

export function toSchool(r: Row): School {
  const out = { ...r, id: Number(r.id), applying: !!Number(r.applying), casper: !!Number(r.casper), preview: !!Number(r.preview) } as Record<string, unknown>;
  for (const k of SCHOOL_NUMS) out[k] = n(r[k]);
  for (const k of SCHOOL_DATES) out[k] = s(r[k]);
  return out as unknown as School;
}

export async function listSchools(opts: { archived?: boolean } = {}): Promise<School[]> {
  return (await all<Row>(`SELECT * FROM schools WHERE archived_at IS ${opts.archived ? "NOT NULL" : "NULL"} ORDER BY name COLLATE NOCASE`)).map(toSchool);
}

export async function getSchool(id: number): Promise<School | null> {
  const r = await one<Row>("SELECT * FROM schools WHERE id = ?", [id]);
  return r ? toSchool(r) : null;
}
