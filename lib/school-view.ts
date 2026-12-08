// Small display helpers for schools. Client-safe.
import { FINAL_SCHOOL_STATUSES } from "./lists";
import type { School } from "./types";

export const money = (n: number | null) => (n === null ? "" : `$${n.toLocaleString("en-US")}`);

/** The next open date for a school (deadline, secondary due, interview, decision). */
export function nextDate(s: School, today: string): { label: string; date: string } | null {
  if (FINAL_SCHOOL_STATUSES.includes(s.status)) return null;
  const c = [
    !s.primary_submitted_on && s.primary_deadline && { label: "Primary deadline", date: s.primary_deadline },
    !s.secondary_submitted_on && s.secondary_due && { label: "Secondary due", date: s.secondary_due },
    s.interview_date && s.interview_date >= today && { label: "Interview", date: s.interview_date },
    s.decision_date && s.decision_date >= today && { label: "Decision", date: s.decision_date },
  ].filter((x): x is { label: string; date: string } => !!x);
  return c.sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}

export const TIER_COLOR: Record<string, string> = { reach: "#d9a441", target: "#4a7c59", likely: "#60a5fa" };
