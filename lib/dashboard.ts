import "server-only";
import { groupTotals, listExperiences, listSchools } from "./data";
import { FINAL_SCHOOL_STATUSES } from "./lists";
import { addDays } from "./time";
import { timelineItems } from "./timeline";
import type { ExperienceRow, GroupTotal, School, Settings, TimelineItem } from "./types";

// The dashboard is three fixed sections: Timeline, Schools, Hours.

export type DashData = {
  today: string;
  /** Overdue items and everything in the next 60 days, not done. */
  timeline: TimelineItem[];
  /** Schools still in play (not decided, not "not applying"). */
  schools: School[];
  totals: GroupTotal[];
  /** Active experiences, most hours first. */
  experiences: ExperienceRow[];
};

export async function dashboardData(settings: Settings, today: string): Promise<DashData> {
  const [timeline, schools, totals, experiences] = await Promise.all([
    timelineItems(settings, today, { from: today, to: addDays(today, 60) }),
    settings.features.schools ? listSchools() : Promise.resolve([]),
    groupTotals(settings.categories, settings.hours_goals, today),
    listExperiences(today),
  ]);
  return {
    today,
    timeline,
    schools: schools.filter((s) => !FINAL_SCHOOL_STATUSES.includes(s.status)),
    totals,
    experiences: experiences.filter((e) => e.status === "active").sort((a, b) => b.total_hours - a.total_hours),
  };
}
