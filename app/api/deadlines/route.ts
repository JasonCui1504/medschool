import { getDb } from "@/lib/db";
import { DEADLINE_FIELDS, insertSql } from "@/lib/fields";
import { bad, body, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  if (!DEADLINE_FIELDS.title(b.title)) throw bad("Give it a title.");
  if (!DEADLINE_FIELDS.date(b.date)) throw bad("Pick a date.");
  const { sql, args } = insertSql("deadlines", b, DEADLINE_FIELDS);
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return { id: Number(rs.lastInsertRowid) };
});
