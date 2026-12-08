import { run } from "@/lib/db";
import { EXPERIENCE_FIELDS } from "@/lib/fields";
import { bad, body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("title" in b && !EXPERIENCE_FIELDS.title(b.title)) throw bad("The title can't be empty.");
  const fields = { ...EXPERIENCE_FIELDS, archived_at: (v: unknown) => (v ? new Date().toISOString() : null) };
  if ("archived" in b) b.archived_at = b.archived;
  const { sets, args } = patchSql(b, fields);
  await run(`UPDATE experiences SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

// Permanent delete (with its hour logs). The UI offers Archive first.
export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM experiences WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
