import { getDb } from "@/lib/db";
import { insertSql, SCHOOL_FIELDS } from "@/lib/fields";
import { bad, body, route } from "@/lib/route";

export const POST = route(async (request) => {
  const b = await body(request);
  if (!SCHOOL_FIELDS.name(b.name)) throw bad("Give the school a name.");
  const { sql, args } = insertSql("schools", b, SCHOOL_FIELDS);
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return { id: Number(rs.lastInsertRowid) };
});
