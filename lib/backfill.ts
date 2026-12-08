import { addDays, daysBetween, weekStart } from "./time";

// "Add past hours": spreads hours over a date range as one entry per week
// (dated the first day of that week inside the range), marked source = backfill.
// With preview: true it only returns the entries.

export function backfillEntries(start: string, end: string, perWeek: number | null, total: number | null) {
  const weeks: { date: string; days: number }[] = [];
  for (let ws = weekStart(start); ws <= end; ws = addDays(ws, 7)) {
    const from = ws < start ? start : ws;
    const to = addDays(ws, 6) > end ? end : addDays(ws, 6);
    weeks.push({ date: from, days: daysBetween(from, to) + 1 });
  }
  const totalDays = weeks.reduce((s, w) => s + w.days, 0);
  const target = total ?? ((perWeek ?? 0) * totalDays) / 7;
  // Quarter-hour steps; partial weeks get their share; rounding remainder goes on the last entry.
  const out = weeks.map((w) => ({ date: w.date, hours: Math.round(((target * w.days) / totalDays) * 4) / 4 }));
  const diff = Math.round((target - out.reduce((s, e) => s + e.hours, 0)) * 4) / 4;
  if (out.length) out[out.length - 1].hours = Math.max(0, out[out.length - 1].hours + diff);
  return out.filter((e) => e.hours > 0);
}

