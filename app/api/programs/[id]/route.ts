import { getDb, run } from "@/lib/db";
import { PROGRAM_FIELDS } from "@/lib/fields";
import { bad, body, id, patchSql, route } from "@/lib/route";

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  if ("name" in b && !PROGRAM_FIELDS.name(b.name)) throw bad("The name can't be empty.");
  if ("archived" in b) b.archived_at = b.archived;
  const { sets, args } = patchSql(b, { ...PROGRAM_FIELDS, archived_at: (v: unknown) => (v ? new Date().toISOString() : null) });
  await run(`UPDATE programs SET ${sets} WHERE id = ?`, [...args, id(p.id)]);
  return { ok: true };
});

// Permanent delete with its checklist. Deadlines linked to it stay, unlinked.
export const DELETE = route<{ id: string }>(async (_r, p) => {
  const pid = id(p.id);
  const db = await getDb();
  await db.batch(
    [
      { sql: "DELETE FROM checklist_items WHERE parent_type = 'program' AND parent_id = ?", args: [pid] },
      { sql: "UPDATE deadlines SET program_id = NULL WHERE program_id = ?", args: [pid] },
      { sql: "DELETE FROM programs WHERE id = ?", args: [pid] },
    ],
    "write"
  );
  return { ok: true };
});
