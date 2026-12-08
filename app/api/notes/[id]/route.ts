import { run } from "@/lib/db";
import { NOTE_FIELDS } from "@/lib/fields";
import { body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("date" in b && !NOTE_FIELDS.date(b.date)) delete b.date;
  const { sets, args } = patchSql(b, NOTE_FIELDS);
  await run(`UPDATE notes SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM notes WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
