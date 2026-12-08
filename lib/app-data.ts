import "server-only";
import { all } from "./db";
import { getSettings } from "./settings";
import { localDate } from "./time";
import type { CaptureData, Settings } from "./types";
import { redirect } from "next/navigation";
import type { FeatureId } from "./features";
import { requireUser } from "./auth";

export function todayIn(settings: Settings): string {
  return localDate(new Date(), settings.time_zone);
}

/** For a page: sends you to Settings when its feature is switched off. Returns the settings. */
export async function gate(feature?: FeatureId): Promise<Settings> {
  await requireUser();
  const settings = await getSettings();
  if (feature && !settings.features[feature]) redirect(`/settings?off=${feature}#features`);
  return settings;
}

/** The small lists Quick capture and ⌘K need: active experiences (most recently logged first) and programs. */
export async function captureData(settings: Settings): Promise<CaptureData> {
  const experiences = await all<{ id: number; title: string; color: string; status: string; category: string }>(
    `SELECT e.id, e.title, e.color, e.status, e.category FROM experiences e
     WHERE e.archived_at IS NULL
     ORDER BY CASE WHEN e.status IN ('active','planned') THEN 0 ELSE 1 END,
       COALESCE((SELECT MAX(h.id) FROM hour_logs h WHERE h.experience_id = e.id), 0) DESC, e.title COLLATE NOCASE`
  );
  const programs = await all<{ id: number; name: string }>("SELECT id, name FROM programs WHERE archived_at IS NULL ORDER BY priority, name COLLATE NOCASE");
  const schools = settings.features.schools
    ? await all<{ id: number; name: string }>("SELECT id, name FROM schools WHERE archived_at IS NULL ORDER BY name COLLATE NOCASE")
    : [];
  const color = (e: { color: string; category: string }) => e.color || settings.categories.find((c) => c.key === e.category)?.color || "#8aa498";
  return {
    experiences: experiences.map((e) => ({ id: Number(e.id), title: String(e.title), color: color(e), status: String(e.status) })),
    programs: programs.map((p) => ({ id: Number(p.id), name: String(p.name) })),
    schools: schools.map((p) => ({ id: Number(p.id), name: String(p.name) })),
    today: todayIn(settings),
  };
}
