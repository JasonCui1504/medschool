import "server-only";
import { createClient, type Client } from "@libsql/client";
import { addDays, daysBetween } from "./time";

// The link to the MCAT study app (study.jascui.com). Read-only: Premed HQ opens
// Study's database with a read-only token and reads the exam date, full-lengths
// and study time. Nothing here writes to Study. When the link isn't set up or
// Study can't be reached, everything falls back to what's typed into Path.

export type StudyExam = { date: string; name: string; total: number; cp: number; cars: number; bb: number; ps: number };
export type StudySummary = {
  /** Link to the Study site. */
  url: string;
  examDate: string | null;
  /** Full-lengths with all four sections scored, oldest first. */
  exams: StudyExam[];
  /** Projected total from the full-lengths (same method Study uses), or null with none logged. */
  projection: { projected: number; low: number; high: number; exams: number } | null;
  /** Minutes studied in the last 7 and 28 days (finished sessions). */
  minutes7: number;
  minutes28: number;
};

export const STUDY_SITE = process.env.PREMED_STUDY_SITE_URL || "https://study.jascui.com";
const SECTIONS = ["cp", "cars", "bb", "ps"] as const;
const TTL_MS = 5 * 60_000;
const TIMEOUT_MS = 4000;

let client: Client | null = null;
let cache: { at: number; key: string; value: StudySummary | null } | null = null;

export function studyLinked(): boolean {
  return !!process.env.PREMED_STUDY_DATABASE_URL;
}

function db(): Client {
  if (!client) client = createClient({ url: process.env.PREMED_STUDY_DATABASE_URL!, authToken: process.env.PREMED_STUDY_DATABASE_AUTH_TOKEN });
  return client;
}

async function rows<T>(sql: string, args: (string | number)[] = []): Promise<T[]> {
  const r = await db().execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]]))) as T[];
}

/** Study's projection: recency-weighted level of the last four full-lengths (AAMC 1.5×), half the trend carried to test day. */
function project(exams: (StudyExam & { aamc: boolean })[], today: string, examDate: string | null): StudySummary["projection"] {
  if (!exams.length) return null;
  const daysLeft = examDate && examDate > today ? daysBetween(today, examDate) : null;
  const clamp = (v: number) => Math.min(132, Math.max(118, v));
  let total = 0;
  let spreadSq = 0;
  for (const s of SECTIONS) {
    const pts = exams.map((e) => ({ x: daysBetween(exams[0].date, e.date), y: e[s], aamc: e.aamc }));
    const recent = pts.slice(-4).reverse();
    const rw = [1, 0.7, 0.5, 0.35];
    let sw = 0;
    let sy = 0;
    recent.forEach((p, i) => {
      const w = rw[i] * (p.aamc ? 1.5 : 1);
      sw += w;
      sy += w * p.y;
    });
    let gain = 0;
    if (pts.length >= 3 && daysLeft != null && pts[pts.length - 1].x - pts[0].x >= 7) {
      const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
      const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      const den = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0);
      const slope = den ? pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / den : 0;
      gain = Math.max(-1, Math.min(3, slope * daysLeft * 0.5));
    }
    const ys = recent.map((p) => p.y);
    const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
    const sd = ys.length > 1 ? Math.sqrt(ys.reduce((a, y) => a + (y - mean) ** 2, 0) / (ys.length - 1)) : 1.5;
    const spread = Math.max(1, Math.round(sd));
    const p = Math.round(clamp(sy / sw + gain));
    total += p;
    spreadSq += ((clamp(p + spread) - clamp(p - spread)) / 2) ** 2;
  }
  const spread = Math.max(3, Math.round(Math.sqrt(spreadSq)));
  return { projected: total, low: Math.max(472, total - spread), high: Math.min(528, total + spread), exams: exams.length };
}

async function load(today: string): Promise<StudySummary> {
  const [settings, exams, mins] = await Promise.all([
    rows<{ value: string }>("SELECT value FROM settings WHERE key = 'exam_date'"),
    rows<Record<string, unknown>>(
      `SELECT e.date, e.name, e.cp, e.cars, e.bb, e.ps,
         (EXISTS (SELECT 1 FROM aamc_materials m WHERE m.exam_id = e.id) OR e.name LIKE '%AAMC%') AS aamc
       FROM exams e WHERE e.kind = 'full_length' AND e.cp IS NOT NULL AND e.cars IS NOT NULL AND e.bb IS NOT NULL AND e.ps IS NOT NULL
       ORDER BY e.date, e.id`,
    ),
    rows<{ d7: number | null; d28: number | null }>(
      `SELECT SUM(CASE WHEN local_date > ? THEN minutes END) AS d7, SUM(minutes) AS d28
       FROM sessions WHERE ended_at IS NOT NULL AND local_date > ? AND local_date <= ?`,
      [addDays(today, -7), addDays(today, -28), today],
    ),
  ]);
  let examDate: string | null = null;
  try {
    const v = settings[0] ? JSON.parse(settings[0].value) : null;
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) examDate = v;
  } catch {}
  const list = exams.map((e) => {
    const s = { cp: Number(e.cp), cars: Number(e.cars), bb: Number(e.bb), ps: Number(e.ps) };
    return { date: String(e.date), name: String(e.name), ...s, total: s.cp + s.cars + s.bb + s.ps, aamc: !!Number(e.aamc) };
  });
  return {
    url: STUDY_SITE,
    examDate,
    exams: list.map((e) => ({ date: e.date, name: e.name, total: e.total, cp: e.cp, cars: e.cars, bb: e.bb, ps: e.ps })),
    projection: project(list, today, examDate),
    minutes7: Number(mins[0]?.d7 ?? 0),
    minutes28: Number(mins[0]?.d28 ?? 0),
  };
}

/** Study's summary, or null when the link isn't set up or Study can't be reached (cached for 5 minutes). */
export async function studySummary(today: string): Promise<StudySummary | null> {
  if (!studyLinked()) return null;
  if (cache && cache.key === today && Date.now() - cache.at < TTL_MS) return cache.value;
  let value: StudySummary | null = null;
  try {
    value = await Promise.race([load(today), new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), TIMEOUT_MS))]);
  } catch (err) {
    console.error("Study link:", err instanceof Error ? err.message : err);
  }
  cache = { at: Date.now(), key: today, value };
  return value;
}
