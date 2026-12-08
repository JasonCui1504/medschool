import { all, DATA_TABLES } from "@/lib/db";
import { route } from "@/lib/route";

// Settings → Data. JSON: every table (not logins or push subscriptions).
// CSV: ?format=csv&what=experiences|hours.

function csv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

function download(content: string, name: string, type: string) {
  return new Response(content, { headers: { "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
}

export const GET = route(async (request) => {
  const params = request.nextUrl.searchParams;
  const stamp = new Date().toISOString().slice(0, 10);
  if (params.get("format") === "csv") {
    if (params.get("what") === "hours") {
      const rows = await all<Record<string, unknown>>(
        `SELECT h.date, e.title AS experience, e.category, h.hours, h.note, h.source FROM hour_logs h JOIN experiences e ON e.id = h.experience_id ORDER BY h.date, e.title`
      );
      return download(csv(rows), `premed-hours-${stamp}.csv`, "text/csv; charset=utf-8");
    }
    const rows = await all<Record<string, unknown>>(
      `SELECT e.title, e.organization, e.category, CASE e.clinical WHEN 1 THEN 'yes' ELSE 'no' END AS clinical, e.patient_contact,
        e.city, e.state, e.country, e.start_date, e.end_date, e.status, e.typical_hours_per_week,
        COALESCE((SELECT SUM(hours) FROM hour_logs h WHERE h.experience_id = e.id), 0) AS total_hours,
        e.contact_name, e.contact_title, e.contact_email, e.contact_phone, e.summary,
        CASE WHEN e.archived_at IS NULL THEN '' ELSE 'archived' END AS archived
       FROM experiences e ORDER BY e.title`
    );
    return download(csv(rows), `premed-experiences-${stamp}.csv`, "text/csv; charset=utf-8");
  }
  const tables: Record<string, unknown[]> = {};
  for (const t of DATA_TABLES) tables[t] = await all(`SELECT * FROM ${t}`);
  const out = { app: "premed-hq", version: 1, exported_at: new Date().toISOString(), tables };
  return download(JSON.stringify(out, null, 1), `premed-export-${stamp}.json`, "application/json");
});
