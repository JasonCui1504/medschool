import { run } from "@/lib/db";
import { SCHOOL_FIELDS } from "@/lib/fields";
import { bad, body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("name" in b && !SCHOOL_FIELDS.name(b.name)) throw bad("The name can't be empty.");
  if ("archived" in b) b.archived_at = b.archived;
  const { sets, args } = patchSql(b, { ...SCHOOL_FIELDS, archived_at: (v: unknown) => (v ? new Date().toISOString() : null) });
  await run(`UPDATE schools SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM schools WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
