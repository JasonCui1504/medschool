import "server-only";
import { bool, date, json, num, oneOf, str, strArray, text } from "./route";
import { DEADLINE_KINDS, EXPERIENCE_STATUSES, NOTE_KINDS, PATIENT_CONTACT, PROGRAM_STATUSES, PROGRAM_TYPES, STRENGTHS, NOTE_USES } from "./lists";

// Cleaners for each table's editable fields, used by create (all keys) and
// PATCH (only the keys sent). See lib/route.ts patchSql.

type Cleaner = (v: unknown) => string | number | null;
const keys = <T extends readonly { key: string }[]>(l: T) => l.map((x) => x.key) as T[number]["key"][];
const links = (v: unknown) =>
  JSON.stringify(
    (Array.isArray(v) ? v : [])
      .map((l) => (l && typeof l === "object" ? (l as Record<string, unknown>) : {}))
      .map((l) => ({ label: str(l.label).slice(0, 100), url: str(l.url).slice(0, 1000) }))
      .filter((l) => l.url)
  );
const quarter = (v: unknown) => {
  const n = num(v);
  return n === null ? null : Math.round(n * 4) / 4;
};

export const EXPERIENCE_FIELDS: Record<string, Cleaner> = {
  title: (v) => text(v, 200),
  organization: (v) => text(v, 200),
  category: (v) => text(v, 60) || "other",
  clinical: bool,
  patient_contact: (v) => oneOf(v, keys(PATIENT_CONTACT), "none"),
  shadowing_specialty: (v) => text(v, 100),
  shadowing_degree: (v) => oneOf(v, ["", "MD", "DO", "other"], ""),
  city: (v) => text(v, 100),
  state: (v) => text(v, 100),
  country: (v) => text(v, 100),
  start_date: date,
  end_date: date,
  status: (v) => oneOf(v, keys(EXPERIENCE_STATUSES), "active"),
  typical_hours_per_week: (v) => {
    const n = num(v);
    return n === null || n < 0 ? null : Math.min(n, 168);
  },
  anticipated_end_date: date,
  contact_name: (v) => text(v, 200),
  contact_title: (v) => text(v, 200),
  contact_email: (v) => text(v, 200),
  contact_phone: (v) => text(v, 50),
  summary: (v) => text(v, 5000),
  meaningful_candidate: bool,
  color: (v) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : ""),
  links,
};

export const HOUR_FIELDS: Record<string, Cleaner> = {
  date,
  hours: quarter,
  note: (v) => text(v, 500),
};

export const NOTE_FIELDS: Record<string, Cleaner> = {
  kind: (v) => oneOf(v, keys(NOTE_KINDS), "note"),
  title: (v) => text(v, 200),
  body: (v) => text(v, 10000),
  date,
  experience_id: (v) => (num(v) && Number(v) > 0 ? Number(v) : null),
  competencies: (v) => json(strArray(v)),
  themes: (v) => json(strArray(v).map((t) => t.toLowerCase())),
  uses: (v) => json(strArray(v).filter((u) => keys(NOTE_USES).includes(u as never))),
  strength: (v) => oneOf(v, keys(STRENGTHS), "raw"),
  pinned: bool,
};

export const PROGRAM_FIELDS: Record<string, Cleaner> = {
  name: (v) => text(v, 200),
  type: (v) => oneOf(v, keys(PROGRAM_TYPES), "other"),
  organization: (v) => text(v, 200),
  url: (v) => text(v, 1000),
  portal_url: (v) => text(v, 1000),
  status: (v) => oneOf(v, keys(PROGRAM_STATUSES), "researching"),
  priority: (v) => Math.min(3, Math.max(1, Math.round(num(v) ?? 2))),
  term: (v) => text(v, 100),
  fee: (v) => {
    const n = num(v);
    return n === null || n < 0 ? null : n;
  },
  decision_date: date,
  notes: (v) => text(v, 10000),
};

export const CHECKLIST_FIELDS: Record<string, Cleaner> = {
  label: (v) => text(v, 300),
  due_date: date,
  link: (v) => text(v, 1000),
  sort: (v) => Math.round(num(v) ?? 0),
};

export const DEADLINE_FIELDS: Record<string, Cleaner> = {
  title: (v) => text(v, 300),
  date,
  time: (v) => (typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : null),
  kind: (v) => oneOf(v, keys(DEADLINE_KINDS), "deadline"),
  category: (v) => text(v, 60),
  program_id: (v) => (num(v) && Number(v) > 0 ? Number(v) : null),
  remind: (v) => JSON.stringify((Array.isArray(v) ? v : [7, 1, 0]).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 365)),
  link: (v) => text(v, 1000),
  notes: (v) => text(v, 5000),
};

/** Values for an INSERT from a body: every field, cleaned (missing ones get the cleaner's default). */
export function insertSql(table: string, b: Record<string, unknown>, fields: Record<string, Cleaner>, extra: Record<string, string | number | null> = {}) {
  const cols = [...Object.keys(fields).filter((k) => k in b), ...Object.keys(extra)];
  const args = [...Object.keys(fields).filter((k) => k in b).map((k) => fields[k](b[k])), ...Object.values(extra)];
  return { sql: `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, args };
}
