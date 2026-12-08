import { run } from "@/lib/db";
import { CHECKLIST_FIELDS } from "@/lib/fields";
import { body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("done" in b) b.done_at = b.done;
  const { sets, args } = patchSql(b, { ...CHECKLIST_FIELDS, done_at: (v: unknown) => (v ? new Date().toISOString() : null) });
  await run(`UPDATE checklist_items SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

export const DELETE = route<{ id: string }>(async (_r, p) => {
  await run("DELETE FROM checklist_items WHERE id = ?", [id(p.id)]);
  return { ok: true };
});
