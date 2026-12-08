import "server-only";
import { all, run } from "./db";
import { cleanFeatures } from "./features";
import { DEFAULT_CATEGORIES, DEFAULT_COMPETENCIES, DEFAULT_DEADLINE_CATEGORIES, DEFAULT_THEMES, GROUPS, type Category } from "./lists";
import { DEFAULT_PHONE_BOXES, BOX_VIEWS } from "./boxes";
import { isDate } from "./time";
import type { Countdown, HoursGoal, Settings } from "./types";

// Settings are stored one JSON value per key, so adding a setting never needs a migration.

export const DEFAULT_SETTINGS: Settings = {
  time_zone: process.env.DEFAULT_TIME_ZONE || "America/New_York",
  grid_layout: null,
  phone_boxes: DEFAULT_PHONE_BOXES,
  features: cleanFeatures({}),
  cycle_year: null,
  submit_target: null,
  mcat_date: null,
  countdowns: [],
  hours_goals: [],
  lock_layout: false,
  categories: DEFAULT_CATEGORIES,
  competencies: DEFAULT_COMPETENCIES,
  themes: DEFAULT_THEMES,
  deadline_categories: DEFAULT_DEADLINE_CATEGORIES,
};

const strList = (v: unknown, fallback: string[]) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean))] : fallback;

const groupKeys: string[] = GROUPS.map((g) => g.key);

export function cleanCategories(v: unknown): Category[] {
  if (!Array.isArray(v)) return DEFAULT_CATEGORIES;
  const seen = new Set<string>();
  const out: Category[] = [];
  for (const c of v) {
    if (!c || typeof c !== "object") continue;
    const o = c as Record<string, unknown>;
    const label = typeof o.label === "string" ? o.label.trim() : "";
    if (!label) continue;
    let key = typeof o.key === "string" && o.key.trim() ? o.key.trim() : label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    while (seen.has(key)) key += "_";
    seen.add(key);
    out.push({
      key,
      label,
      short: typeof o.short === "string" && o.short.trim() ? o.short.trim() : label,
      clinical: !!o.clinical,
      color: typeof o.color === "string" && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : "#8aa498",
      group: (groupKeys.includes(o.group as string) ? o.group : "other") as Category["group"],
    });
  }
  return out.length ? out : DEFAULT_CATEGORIES;
}

function cleanGoals(v: unknown): HoursGoal[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((g) => g as Record<string, unknown>)
    .filter((g) => g && groupKeys.includes(g.group as string) && Number(g.target_hours) > 0)
    .map((g) => ({ group: g.group as HoursGoal["group"], target_hours: Number(g.target_hours), by_date: isDate(g.by_date) ? g.by_date : null }));
}

function cleanCountdowns(v: unknown): Countdown[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((c) => c as Record<string, unknown>)
    .filter((c) => c && typeof c.label === "string" && c.label.trim() && isDate(c.date))
    .map((c) => ({ label: (c.label as string).trim(), date: c.date as string }));
}

/** Validates one setting; returns undefined for an unknown key or bad value. */
export function cleanSetting<K extends keyof Settings>(key: K, v: unknown): Settings[K] | undefined {
  const out = ((): unknown => {
    switch (key) {
      case "time_zone":
        if (typeof v !== "string") return undefined;
        try {
          new Intl.DateTimeFormat("en-US", { timeZone: v });
          return v;
        } catch {
          return undefined;
        }
      case "grid_layout":
        return v === null || Array.isArray(v) ? v : undefined;
      case "phone_boxes":
        return Array.isArray(v) ? v.filter((x) => BOX_VIEWS.some((b) => b.view === x)) : undefined;
      case "features":
        return cleanFeatures(v);
      case "cycle_year":
        return v === null || v === "" ? null : Number.isInteger(Number(v)) && Number(v) > 2000 && Number(v) < 2100 ? Number(v) : undefined;
      case "submit_target":
      case "mcat_date":
        return v === null || v === "" ? null : isDate(v) ? v : undefined;
      case "countdowns":
        return cleanCountdowns(v);
      case "hours_goals":
        return cleanGoals(v);
      case "lock_layout":
        return !!v;
      case "categories":
        return cleanCategories(v);
      case "competencies":
        return strList(v, DEFAULT_COMPETENCIES);
      case "themes":
        return strList(v, DEFAULT_THEMES);
      case "deadline_categories":
        return strList(v, DEFAULT_DEADLINE_CATEGORIES);
      default:
        return undefined;
    }
  })();
  return out as Settings[K] | undefined;
}

export async function getSettings(): Promise<Settings> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (!(r.key in DEFAULT_SETTINGS)) continue;
    try {
      const v = cleanSetting(r.key as keyof Settings, JSON.parse(r.value));
      if (v !== undefined) (s as Record<string, unknown>)[r.key] = v;
    } catch {}
  }
  return s;
}

/** Saves the valid keys of a partial settings object; returns the keys that were rejected. */
export async function saveSettings(patch: Record<string, unknown>): Promise<string[]> {
  const rejected: string[] = [];
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in DEFAULT_SETTINGS)) {
      rejected.push(key);
      continue;
    }
    const v = cleanSetting(key as keyof Settings, value);
    if (v === undefined) {
      rejected.push(key);
      continue;
    }
    await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [key, JSON.stringify(v)]);
  }
  return rejected;
}
