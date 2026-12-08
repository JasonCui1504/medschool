import { getDb } from "@/lib/db";
import { insertSql, NOTE_FIELDS } from "@/lib/fields";
import { bad, body, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  if (!NOTE_FIELDS.body(b.body) && !NOTE_FIELDS.title(b.title)) throw bad("Write something first.");
  if (!NOTE_FIELDS.date(b.date)) throw bad("Pick a date.");
  const { sql, args } = insertSql("notes", b, NOTE_FIELDS);
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return { id: Number(rs.lastInsertRowid) };
});
