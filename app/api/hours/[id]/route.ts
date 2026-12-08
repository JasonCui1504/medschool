import { run } from "@/lib/db";
import { HOUR_FIELDS } from "@/lib/fields";
import { bad, body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("hours" in b) {
    const h = HOUR_FIELDS.hours(b.hours) as number | null;
    if (!h || h <= 0 || h > 200) throw bad("Enter a positive number of hours.");
  }
  if ("date" in b && !HOUR_FIELDS.date(b.date)) throw bad("Pick a date.");
  const { sets, args } = patchSql(b, HOUR_FIELDS);
  await run(`UPDATE hour_logs SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM hour_logs WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
