import { run } from "@/lib/db";
import { DEADLINE_FIELDS } from "@/lib/fields";
import { bad, body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("title" in b && !DEADLINE_FIELDS.title(b.title)) throw bad("The title can't be empty.");
  if ("date" in b && !DEADLINE_FIELDS.date(b.date)) throw bad("Pick a date.");
  if ("done" in b) b.done_at = b.done;
  const { sets, args } = patchSql(b, { ...DEADLINE_FIELDS, done_at: (v: unknown) => (v ? new Date().toISOString() : null) });
  await run(`UPDATE deadlines SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM deadlines WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
