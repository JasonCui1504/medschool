import { getDb } from "@/lib/db";
import { insertSql, PROGRAM_FIELDS } from "@/lib/fields";
import { PROGRAM_TEMPLATES } from "@/lib/lists";
import { bad, body, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  if (!PROGRAM_FIELDS.name(b.name)) throw bad("Give the program a name.");
  const template = PROGRAM_TEMPLATES.find((t) => t.key === b.template);
  if (template && !("type" in b)) b.type = template.type;
  const { sql, args } = insertSql("programs", b, PROGRAM_FIELDS);
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  const pid = Number(rs.lastInsertRowid);
  if (template?.items.length) {
    await db.batch(
      template.items.map((label, i) => ({ sql: "INSERT INTO checklist_items (parent_type, parent_id, label, sort) VALUES ('program', ?, ?, ?)", args: [pid, label, i] })),
      "write"
    );
  }
  return { id: pid };
});
