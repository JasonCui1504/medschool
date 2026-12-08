import { getDb, one } from "@/lib/db";
import { CHECKLIST_FIELDS } from "@/lib/fields";
import { bad, body, id, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  const label = CHECKLIST_FIELDS.label(b.label);
  if (!label) throw bad("Write the step first.");
  const parentId = id(b.parent_id);
  const parentType = "program";
  const max = await one<{ m: number | null }>("SELECT MAX(sort) AS m FROM checklist_items WHERE parent_type = ? AND parent_id = ?", [parentType, parentId]);
  const db = await getDb();
  const rs = await db.execute({
    sql: "INSERT INTO checklist_items (parent_type, parent_id, label, due_date, link, sort) VALUES (?, ?, ?, ?, ?, ?)",
    args: [parentType, parentId, label, CHECKLIST_FIELDS.due_date(b.due_date), CHECKLIST_FIELDS.link(b.link), Number(max?.m ?? -1) + 1],
  });
  return { id: Number(rs.lastInsertRowid) };
});

// Reorder: { ids: [..] } in the new order.
export const PUT = route(async (request) => {
  const b = await body(request);
  if (!Array.isArray(b.ids)) throw bad("Expected ids");
  const db = await getDb();
  await db.batch(
    b.ids.map((x, i) => ({ sql: "UPDATE checklist_items SET sort = ? WHERE id = ?", args: [i, id(x)] })),
    "write"
  );
  return { ok: true };
});
