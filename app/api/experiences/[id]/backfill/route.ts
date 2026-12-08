import { getDb } from "@/lib/db";
import { bad, body, date, id, num, route } from "@/lib/route";
import { backfillEntries } from "@/lib/backfill";
import { daysBetween } from "@/lib/time";

export const POST = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  const start = date(b.start);
  const end = date(b.end);
  if (!start || !end || end < start) throw bad("Pick a start and end date (end on or after start).");
  if (daysBetween(start, end) > 366 * 10) throw bad("That range is too long.");
  const perWeek = num(b.per_week);
  const total = num(b.total);
  if (!(perWeek && perWeek > 0) && !(total && total > 0)) throw bad("Enter hours per week or a total.");
  const entries = backfillEntries(start, end, perWeek && perWeek > 0 ? perWeek : null, total && total > 0 ? total : null);
  if (b.preview) return { entries };
  const expId = id(p.id);
  const db = await getDb();
  await db.batch(
    entries.map((e) => ({ sql: "INSERT INTO hour_logs (experience_id, date, hours, note, source) VALUES (?, ?, ?, ?, 'backfill')", args: [expId, e.date, e.hours, typeof b.note === "string" ? b.note.slice(0, 500) : ""] })),
    "write"
  );
  return { ok: true, count: entries.length };
});
