import { all, DATA_TABLES, getDb } from "@/lib/db";
import { bad, body, route } from "@/lib/route";

// Restores a JSON export into an empty database (no experiences, hours, notes,
// programs or deadlines yet). Settings in the file replace the current ones.
export const POST = route(async (request) => {
  const b = await body(request);
  const tables = b.tables as Record<string, unknown> | undefined;
  if (b.app !== "premed-hq" || !tables || typeof tables !== "object") throw bad("That isn't a Premed HQ export file.");
  for (const t of DATA_TABLES) {
    if (t === "settings") continue;
    const [{ n }] = await all<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`);
    if (Number(n) > 0) throw bad("Import only works into an empty database, and this one already has data.");
  }
  const db = await getDb();
  const stmts: { sql: string; args: (string | number | null)[] }[] = [];
  const counts: Record<string, number> = {};
  for (const t of DATA_TABLES) {
    const rows = tables[t];
    if (!Array.isArray(rows)) continue;
    const cols = new Set((await all<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
    if (t === "settings") stmts.push({ sql: "DELETE FROM settings", args: [] });
    for (const r of rows) {
      if (!r || typeof r !== "object") continue;
      const entries = Object.entries(r as Record<string, unknown>).filter(([k, v]) => cols.has(k) && (v === null || ["string", "number"].includes(typeof v)));
      if (!entries.length) continue;
      stmts.push({
        sql: `INSERT INTO ${t} (${entries.map(([k]) => k).join(", ")}) VALUES (${entries.map(() => "?").join(", ")})`,
        args: entries.map(([, v]) => v as string | number | null),
      });
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }
  await db.batch(stmts, "write");
  return { ok: true, counts };
});
