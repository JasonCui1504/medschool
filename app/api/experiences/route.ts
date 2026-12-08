import { getDb } from "@/lib/db";
import { EXPERIENCE_FIELDS, insertSql } from "@/lib/fields";
import { bad, body, route } from "@/lib/route";
import { getSettings } from "@/lib/settings";

export const POST = route(async (request) => {
  const b = await body(request);
  if (!EXPERIENCE_FIELDS.title(b.title)) throw bad("Give the experience a title.");
  // "Clinical" defaults from the category when not sent.
  if (!("clinical" in b)) {
    const s = await getSettings();
    b.clinical = s.categories.find((c) => c.key === b.category)?.clinical ?? false;
  }
  const { sql, args } = insertSql("experiences", b, EXPERIENCE_FIELDS);
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return { id: Number(rs.lastInsertRowid) };
});
