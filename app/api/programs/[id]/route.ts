import { getDb, one, run } from "@/lib/db";
import { checklist, getProgram } from "@/lib/data";
import { PROGRAM_FIELDS } from "@/lib/fields";
import { bad, body, HttpError, id, patchSql, route } from "@/lib/route";

export const GET = route<{ id: string }>(async (_r, p) => {
  const program = await getProgram(id(p.id));
  if (!program) throw new HttpError(404, "Not found");
  return { program, items: await checklist("program", program.id) };
});

export const PATCH = route<{ id: string }>(async (request, p) => {
  const b = await body(request);
  // A dated progress note goes on top of the program's notes.
  if (typeof b.append_note === "string" && b.append_note.trim()) {
    const cur = await one<{ notes: string }>("SELECT notes FROM programs WHERE id = ?", [id(p.id)]);
    if (!cur) throw new HttpError(404, "Not found");
    const day = typeof b.note_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.note_date) ? b.note_date : new Date().toISOString().slice(0, 10);
    b.notes = `${day}: ${b.append_note.trim()}${cur.notes ? "\n" + cur.notes : ""}`;
  }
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
