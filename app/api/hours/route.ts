import { getDb, one } from "@/lib/db";
import { HOUR_FIELDS } from "@/lib/fields";
import { bad, body, id, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  const expId = id(b.experience_id);
  if (!(await one("SELECT id FROM experiences WHERE id = ?", [expId]))) throw bad("Pick an experience.");
  const date = HOUR_FIELDS.date(b.date);
  const hours = HOUR_FIELDS.hours(b.hours) as number | null;
  if (!date) throw bad("Pick a date.");
  if (!hours || hours <= 0 || hours > 24) throw bad("Enter hours between 0.25 and 24.");
  const db = await getDb();
  const rs = await db.execute({
    sql: "INSERT INTO hour_logs (experience_id, date, hours, note, source) VALUES (?, ?, ?, ?, 'log')",
    args: [expId, date, hours, HOUR_FIELDS.note(b.note)],
  });
  return { id: Number(rs.lastInsertRowid) };
});
