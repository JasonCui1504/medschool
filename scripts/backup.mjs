#!/usr/bin/env node
// Copies every table of your data into dated JSON files. Run weekly by the
// backup repo's GitHub Action (docs/backups.md), or by hand:
//   node scripts/backup.mjs backups
//
// Env (read-only database tokens are enough):
//   PREMED_DATABASE_URL, PREMED_DATABASE_AUTH_TOKEN  → <out>/premed/YYYY-MM-DD.json
//   STUDY_DATABASE_URL,  STUDY_DATABASE_AUTH_TOKEN   → <out>/study/YYYY-MM-DD.json (optional)
//
// The files are the same format as each app's own export: Premed HQ's restores
// with Settings → Data → Import; Study's matches its Settings → Backup file.
// Logins and push keys are left out. Exits non-zero if any configured database
// fails, so GitHub emails you when a backup didn't happen.

import { createClient } from "@libsql/client";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PAGE = 1000;

const APPS = [
  {
    name: "premed",
    url: process.env.PREMED_DATABASE_URL,
    token: process.env.PREMED_DATABASE_AUTH_TOKEN,
    header: { app: "premed-hq", version: 1 },
    // Same list and order as DATA_TABLES in lib/db.ts.
    tables: ["experiences", "hour_logs", "programs", "checklist_items", "deadlines", "notes", "schools", "settings"],
  },
  {
    name: "study",
    url: process.env.STUDY_DATABASE_URL,
    token: process.env.STUDY_DATABASE_AUTH_TOKEN,
    header: { format: "mcat-study-backup", version: 1 },
    // Same list as BACKUP_TABLES in the study app's lib/backup.ts.
    tables: [
      "settings", "tasks", "block_templates", "decks", "cards", "reviews", "sessions", "practice_sets", "questions",
      "question_attempts", "cars_passages", "exams", "aamc_materials", "mistakes", "topic_ratings", "checkins", "books",
      "chapters", "book_sections",
    ],
  },
];

async function dump(app) {
  const db = createClient({ url: app.url, authToken: app.token });
  const existing = new Set((await db.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map((r) => String(r.name)));
  const tables = {};
  const counts = {};
  for (const t of app.tables) {
    if (!existing.has(t)) continue;
    const rows = [];
    for (let offset = 0; ; offset += PAGE) {
      const r = await db.execute({ sql: `SELECT * FROM ${t} ORDER BY rowid LIMIT ? OFFSET ?`, args: [PAGE, offset] });
      for (const row of r.rows) rows.push(Object.fromEntries(r.columns.map((c, i) => [c, typeof row[i] === "bigint" ? Number(row[i]) : row[i]])));
      if (r.rows.length < PAGE) break;
    }
    tables[t] = rows;
    counts[t] = rows.length;
  }
  db.close();
  return { file: { ...app.header, exported_at: new Date().toISOString(), tables }, counts };
}

const out = process.argv[2] || "backups";
const stamp = new Date().toISOString().slice(0, 10);
let failed = false;
let any = false;
for (const app of APPS) {
  if (!app.url) continue;
  any = true;
  try {
    const { file, counts } = await dump(app);
    const dir = join(out, app.name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${stamp}.json`), JSON.stringify(file, null, 1) + "\n");
    const total = Object.values(counts).reduce((a, n) => a + n, 0);
    console.log(`${app.name}: ${total} rows → ${join(dir, `${stamp}.json`)}`);
  } catch (err) {
    failed = true;
    console.error(`${app.name}: backup failed: ${err instanceof Error ? err.message : err}`);
  }
}
if (!any) {
  console.error("No database configured: set PREMED_DATABASE_URL (and optionally STUDY_DATABASE_URL).");
  process.exit(1);
}
process.exit(failed ? 1 : 0);
