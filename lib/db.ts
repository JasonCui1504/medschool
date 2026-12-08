import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "fs";
import { dirname, resolve } from "path";

// Local dev uses a SQLite file (gitignored). Production points
// PREMED_DATABASE_URL at a Turso/libSQL database, since Vercel's filesystem
// doesn't persist. Tables are created on first use; migrations below add
// columns to databases made by older versions.
const DEFAULT_URL = "file:.data/premed.db";

const TS = `created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))`;

const SCHEMA = [
  // Logins: scrypt "salt:hash" per username (see lib/auth.ts).
  `CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    hash TEXT NOT NULL,
    ${TS}
  )`,
  // One JSON value per key (see lib/settings.ts).
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS experiences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'other',
    clinical INTEGER NOT NULL DEFAULT 0,
    patient_contact TEXT NOT NULL DEFAULT 'none',
    shadowing_specialty TEXT NOT NULL DEFAULT '',
    shadowing_degree TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT 'USA',
    start_date TEXT,
    end_date TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    typical_hours_per_week REAL,
    anticipated_end_date TEXT,
    contact_name TEXT NOT NULL DEFAULT '',
    contact_title TEXT NOT NULL DEFAULT '',
    contact_email TEXT NOT NULL DEFAULT '',
    contact_phone TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    meaningful_candidate INTEGER NOT NULL DEFAULT 0,
    color TEXT NOT NULL DEFAULT '',
    links TEXT NOT NULL DEFAULT '[]',
    archived_at TEXT,
    ${TS}
  )`,
  `CREATE TABLE IF NOT EXISTS hour_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    experience_id INTEGER NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    hours REAL NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'log',
    ${TS}
  )`,
  `CREATE INDEX IF NOT EXISTS hour_logs_exp ON hour_logs (experience_id, date)`,
  `CREATE INDEX IF NOT EXISTS hour_logs_date ON hour_logs (date)`,
  `CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL DEFAULT 'note',
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    date TEXT NOT NULL,
    experience_id INTEGER REFERENCES experiences(id) ON DELETE SET NULL,
    competencies TEXT NOT NULL DEFAULT '[]',
    themes TEXT NOT NULL DEFAULT '[]',
    uses TEXT NOT NULL DEFAULT '[]',
    strength TEXT NOT NULL DEFAULT 'raw',
    pinned INTEGER NOT NULL DEFAULT 0,
    archived_at TEXT,
    ${TS}
  )`,
  `CREATE TABLE IF NOT EXISTS programs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'other',
    organization TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    portal_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'researching',
    priority INTEGER NOT NULL DEFAULT 2,
    term TEXT NOT NULL DEFAULT '',
    fee REAL,
    decision_date TEXT,
    notes TEXT NOT NULL DEFAULT '',
    archived_at TEXT,
    ${TS}
  )`,
  `CREATE TABLE IF NOT EXISTS checklist_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_type TEXT NOT NULL DEFAULT 'program',
    parent_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    due_date TEXT,
    done_at TEXT,
    link TEXT NOT NULL DEFAULT '',
    sort INTEGER NOT NULL DEFAULT 0,
    ${TS}
  )`,
  `CREATE INDEX IF NOT EXISTS checklist_parent ON checklist_items (parent_type, parent_id, sort)`,
  `CREATE TABLE IF NOT EXISTS deadlines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT,
    kind TEXT NOT NULL DEFAULT 'deadline',
    category TEXT NOT NULL DEFAULT '',
    program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
    done_at TEXT,
    remind TEXT NOT NULL DEFAULT '[7,1,0]',
    link TEXT NOT NULL DEFAULT '',
    plan_key TEXT,
    notes TEXT NOT NULL DEFAULT '',
    archived_at TEXT,
    ${TS}
  )`,
  `CREATE INDEX IF NOT EXISTS deadlines_date ON deadlines (date)`,
  // Medical schools, entered by hand (look numbers up in MSAR / school sites; nothing is scraped).
  `CREATE TABLE IF NOT EXISTS schools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    degree TEXT NOT NULL DEFAULT 'MD',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    ownership TEXT NOT NULL DEFAULT '',
    tier TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'researching',
    applying INTEGER NOT NULL DEFAULT 0,
    url TEXT NOT NULL DEFAULT '',
    portal_url TEXT NOT NULL DEFAULT '',
    median_gpa REAL,
    median_mcat INTEGER,
    class_size INTEGER,
    acceptance_rate REAL,
    in_state_pct REAL,
    oos_friendly TEXT NOT NULL DEFAULT '',
    tuition_in_state REAL,
    tuition_out_state REAL,
    cost_of_attendance REAL,
    secondary_fee REAL,
    casper INTEGER NOT NULL DEFAULT 0,
    preview INTEGER NOT NULL DEFAULT 0,
    letters_required TEXT NOT NULL DEFAULT '',
    prereqs TEXT NOT NULL DEFAULT '',
    interview_format TEXT NOT NULL DEFAULT '',
    curriculum TEXT NOT NULL DEFAULT '',
    grading TEXT NOT NULL DEFAULT '',
    mission TEXT NOT NULL DEFAULT '',
    why_us TEXT NOT NULL DEFAULT '',
    pros TEXT NOT NULL DEFAULT '',
    cons TEXT NOT NULL DEFAULT '',
    contacts TEXT NOT NULL DEFAULT '',
    primary_deadline TEXT,
    primary_submitted_on TEXT,
    secondary_received_on TEXT,
    secondary_due TEXT,
    secondary_submitted_on TEXT,
    interview_date TEXT,
    decision_date TEXT,
    notes TEXT NOT NULL DEFAULT '',
    archived_at TEXT,
    ${TS}
  )`,
  // Phase 2 (push reminders): created now so the data model is complete.
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint TEXT PRIMARY KEY,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    user_agent TEXT NOT NULL DEFAULT '',
    ${TS}
  )`,
  `CREATE TABLE IF NOT EXISTS notification_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '/',
    sent_at TEXT NOT NULL
  )`,
];

/** Tables holding your data, in an order that respects foreign keys (export/import). */
export const DATA_TABLES = ["experiences", "hour_logs", "programs", "checklist_items", "deadlines", "notes", "schools", "settings"] as const;

let ready: Promise<Client> | null = null;

async function init(): Promise<Client> {
  const url = process.env.PREMED_DATABASE_URL || DEFAULT_URL;
  if (url.startsWith("file:")) mkdirSync(dirname(resolve(url.slice(5))), { recursive: true });
  const client = createClient({ url, authToken: process.env.PREMED_DATABASE_AUTH_TOKEN });
  await client.execute("PRAGMA foreign_keys = ON");
  await client.batch(SCHEMA, "write");
  return client;
}

export function getDb(): Promise<Client> {
  if (!ready) {
    ready = init().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

export type Arg = InValue;

/** Rows as plain objects (libSQL rows are array-like and don't JSON-serialize cleanly). */
export async function all<T>(sql: string, args: Arg[] = []): Promise<T[]> {
  const db = await getDb();
  const rs = await db.execute({ sql, args });
  return rs.rows.map((r) => ({ ...r }) as T);
}

export async function one<T>(sql: string, args: Arg[] = []): Promise<T | null> {
  return (await all<T>(sql, args))[0] ?? null;
}

export async function run(sql: string, args: Arg[] = []) {
  const db = await getDb();
  return db.execute({ sql, args });
}

export function nowIso(): string {
  return new Date().toISOString();
}
