import "server-only";
import { all } from "./db";
import { groupTotals, listNotes, listSchools } from "./data";
import { FINAL_SCHOOL_STATUSES } from "./lists";
import { addDays, addMonths, daysBetween, fmtHours, niceDate } from "./time";
import { STUDY_SITE, studySummary, type StudySummary } from "./study";
import { timelineItems } from "./timeline";
import type { Settings, TimelineItem } from "./types";

// The Path tab: each part of the application checked against the submit date.
// Every number is computed from your data; only the targets live in settings.

/** When you haven't set a submit target: early June 2028, the start of the summer 2028 cycle. */
export const DEFAULT_SUBMIT = "2028-06-01";
const DEFAULT_CLINICAL = 400;

export type Status = "done" | "on_track" | "behind" | "todo";
export type Milestone = { label: string; date: string; met: boolean };
export type Track = {
  key: "mcat" | "clinical" | "stories" | "schools" | "deadlines";
  title: string;
  href: string;
  status: Status;
  /** The big number or phrase, e.g. "193.5 / 400 h". */
  headline: string;
  /** A short line under the headline. */
  sub: string;
  /** What to do next, in one sentence. */
  next: string;
  milestones: Milestone[];
  /** 0–1, when the track has a natural progress bar. */
  progress: number | null;
  lines: string[];
};

export type PathData = {
  today: string;
  submit: string;
  submitIsDefault: boolean;
  weeksLeft: number;
  tracks: Track[];
  upcoming: TimelineItem[];
  missingCompetencies: string[];
  clinicalIsDefault: boolean;
  /** Set when the Study link is configured; ok is false when Study couldn't be reached. */
  study: { ok: boolean; url: string; summary: StudySummary | null } | null;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Behind when a milestone date has passed unmet; done when every milestone is met. */
function fromMilestones(ms: Milestone[], today: string): Status {
  if (ms.length && ms.every((m) => m.met)) return "done";
  return ms.some((m) => !m.met && m.date < today) ? "behind" : "on_track";
}

export async function pathData(settings: Settings, today: string): Promise<PathData> {
  const submit = settings.submit_target ?? DEFAULT_SUBMIT;
  const plan = settings.path;
  const weeksLeft = Math.max(0, daysBetween(today, submit) / 7);
  const groupOf = (cat: string) => settings.categories.find((c) => c.key === cat)?.group ?? "other";

  const [totals, notes, schools, upcoming, recent, study] = await Promise.all([
    groupTotals(settings.categories, settings.hours_goals, today),
    listNotes(),
    listSchools(),
    timelineItems(settings, today, { from: today, to: addDays(today, 60) }),
    all<{ category: string; hours: number }>(
      `SELECT e.category, SUM(h.hours) AS hours FROM hour_logs h JOIN experiences e ON e.id = h.experience_id
       WHERE e.archived_at IS NULL AND h.date > ? AND h.date <= ? GROUP BY e.category`,
      [addDays(today, -30), today],
    ),
    studySummary(today),
  ]);

  // ── MCAT ────────────────────────────────────────────────
  // With the Study link, the test date and full-lengths come from Study.
  const testDate = study?.examDate ?? settings.mcat_date;
  const practice = study?.exams.length ? study.exams.map((e) => ({ date: e.date, score: e.total, label: e.name })) : plan.mcat_practice;
  const proj = study?.projection ?? null;
  const latestBy = addDays(submit, -35); // scores take about a month to come back
  const lastPractice = practice.at(-1) ?? null;
  const goal = plan.mcat_goal;
  // What to compare with the goal: Study's projection, else the latest practice score.
  const expected = proj?.projected ?? lastPractice?.score ?? null;
  const mcat: Track = {
    key: "mcat",
    title: "MCAT",
    href: "/path#mcat",
    status: "todo",
    headline: "",
    sub: "",
    next: "",
    milestones: [],
    progress: null,
    lines: [],
  };
  if (plan.mcat_score !== null) {
    mcat.headline = `Scored ${plan.mcat_score}`;
    mcat.sub = goal ? `Goal ${goal}` : "Score is in";
    mcat.status = !goal || plan.mcat_score >= goal ? "done" : "behind";
    mcat.next = mcat.status === "done" ? "Done. Nothing left here." : "Below your goal: decide whether to retake, and check it against your schools' medians.";
  } else if (!testDate) {
    mcat.headline = "No test date";
    mcat.sub = goal ? `Goal ${goal}` : "";
    mcat.next = `Pick a test date on or before ${niceDate(latestBy)} so your score is back before you submit.`;
  } else {
    const d = testDate;
    mcat.headline = d < today ? "Waiting on score" : `Test ${niceDate(d)}`;
    mcat.sub = d < today ? `Took it ${niceDate(d)}` : `in ${Math.ceil(daysBetween(today, d) / 7)} weeks${goal ? ` · goal ${goal}` : ""}`;
    const late = d > latestBy;
    const gap = goal && expected !== null ? goal - expected : 0;
    const close = d >= today && daysBetween(today, d) <= 56;
    if (late) {
      mcat.status = "behind";
      mcat.next = `Scores take about a month. Move the test to ${niceDate(latestBy)} or earlier, or push your submit date back.`;
    } else if (close && gap > 3) {
      mcat.status = "behind";
      mcat.next = `${proj ? "Projected score" : "Latest practice"} is ${gap} points under your goal with the test under 8 weeks away. Consider moving the date.`;
    } else {
      mcat.status = "on_track";
      mcat.next =
        d < today
          ? "Add your score here when it's released."
          : study
            ? "Keep logging full-lengths in Study."
            : lastPractice
              ? "Keep logging practice tests."
              : "Log practice test scores as you take them.";
    }
  }
  mcat.milestones = [
    { label: "Test date picked", date: addMonths(submit, -12), met: !!testDate || plan.mcat_score !== null },
    { label: "Test taken (score back before you submit)", date: latestBy, met: plan.mcat_score !== null || (!!testDate && testDate < today) },
  ];
  if (proj && plan.mcat_score === null)
    mcat.lines.push(`Projected ${proj.projected} (${proj.low}–${proj.high}) from ${proj.exams} full-length${proj.exams === 1 ? "" : "s"}`);
  if (lastPractice)
    mcat.lines.push(
      `Latest ${study?.exams.length ? "full-length" : "practice"}: ${lastPractice.score}${lastPractice.label ? ` (${lastPractice.label})` : ""} on ${niceDate(lastPractice.date)}`,
    );
  if (goal && expected !== null && plan.mcat_score === null)
    mcat.lines.push(expected >= goal ? `${proj ? "Projection" : "Practice"} is at or above your goal` : `${goal - expected} points to your goal`);
  if (study)
    mcat.lines.push(`Studied ${fmtHours(round1(study.minutes7 / 60))} h this week · ${fmtHours(round1(study.minutes28 / 60 / 4))} h/week over 4 weeks`);
  if (goal && expected !== null) mcat.progress = Math.max(0, Math.min(1, (expected - 472) / (goal - 472)));

  // ── Clinical hours ──────────────────────────────────────
  const clinicalTotal = totals.find((t) => t.group === "clinical")!;
  const clinicalGoal = clinicalTotal.goal;
  const target = clinicalGoal?.target_hours ?? DEFAULT_CLINICAL;
  const by = clinicalGoal?.by_date ?? submit;
  const hours = clinicalTotal.hours;
  const recent30 = recent.filter((r) => groupOf(r.category) === "clinical").reduce((a, r) => a + Number(r.hours), 0);
  const pace = (recent30 * 7) / 30;
  const weeksToBy = Math.max(0, daysBetween(today, by) / 7);
  const needed = hours >= target ? 0 : weeksToBy > 0 ? (target - hours) / weeksToBy : Infinity;
  const projected = hours + pace * weeksToBy;
  const clinical: Track = {
    key: "clinical",
    title: "Clinical hours",
    href: "/experiences",
    headline: `${fmtHours(hours)} / ${fmtHours(target)} h`,
    sub: `by ${niceDate(by)}`,
    progress: hours / target,
    status: hours >= target ? "done" : hours === 0 && pace === 0 ? "todo" : pace >= needed ? "on_track" : "behind",
    next: "",
    milestones: [
      { label: `Half (${fmtHours(target / 2)} h)`, date: addMonths(by, -9), met: hours >= target / 2 },
      { label: `Three quarters (${fmtHours((target * 3) / 4)} h)`, date: addMonths(by, -4), met: hours >= (target * 3) / 4 },
      { label: `Goal (${fmtHours(target)} h)`, date: by, met: hours >= target },
    ],
    lines: [
      `Last 30 days: ${fmtHours(round1(pace))} h/week`,
      `Needed: ${Number.isFinite(needed) ? fmtHours(Math.ceil(needed * 4) / 4) : "—"} h/week`,
      `At this pace: ≈ ${fmtHours(Math.round(projected))} h by ${niceDate(by, { month: "short", year: "numeric" })}`,
    ],
  };
  if (clinical.status === "done") clinical.next = "Goal reached. Keep going if you can; consistency matters.";
  else if (clinical.status === "todo") clinical.next = "Log your first clinical hours (or add past hours to an experience).";
  else if (clinical.status === "behind")
    clinical.next = Number.isFinite(needed)
      ? `Pick up about ${fmtHours(Math.ceil((needed - pace) * 4) / 4)} more h/week to hit ${fmtHours(target)} h.`
      : "Your goal date has passed: set a new one.";
  else clinical.next = "Keep this pace.";
  if (clinical.status !== "done" && clinical.status !== "todo" && fromMilestones(clinical.milestones, today) === "behind" && pace >= needed) {
    clinical.lines.push("Behind on the checkpoints, but your current pace catches up.");
  }

  // ── Stories ─────────────────────────────────────────────
  const stories = notes.filter((n) => n.kind === "reflection");
  const strong = stories.filter((n) => n.strength === "strong");
  const sg = plan.stories_goal;
  const covered = new Set(stories.flatMap((n) => n.competencies));
  const missingCompetencies = settings.competencies.filter((c) => !covered.has(c));
  const storyMs: Milestone[] = [
    { label: `${Math.ceil(sg / 3)} stories written`, date: addMonths(submit, -12), met: stories.length >= Math.ceil(sg / 3) },
    { label: `${Math.ceil((sg * 2) / 3)} stories written`, date: addMonths(submit, -6), met: stories.length >= Math.ceil((sg * 2) / 3) },
    { label: `${sg} stories marked Strong`, date: addMonths(submit, -2), met: strong.length >= sg },
  ];
  const nextStory = storyMs.find((m) => !m.met);
  const storiesTrack: Track = {
    key: "stories",
    title: "Stories",
    href: "/workshop",
    headline: `${stories.length} ${stories.length === 1 ? "story" : "stories"}`,
    sub: `${strong.length} strong · goal ${sg}`,
    progress: strong.length / sg,
    status: stories.length === 0 ? "todo" : fromMilestones(storyMs, today),
    next: nextStory ? `${nextStory.label} by ${niceDate(nextStory.date)}.` : "All set: these are ready for the personal statement and secondaries.",
    milestones: storyMs,
    lines: [`Competencies covered: ${settings.competencies.length - missingCompetencies.length} of ${settings.competencies.length}`],
  };
  if (stories.length === 0) storiesTrack.next = "Write your first reflection in the Workshop (kind: Reflection).";

  // ── School list ─────────────────────────────────────────
  const inPlay = schools.filter((s) => s.status !== "not_applying");
  const applying = inPlay.filter((s) => s.applying);
  const tiers = { reach: 0, target: 0, likely: 0 } as Record<string, number>;
  for (const s of inPlay) if (s.tier in tiers) tiers[s.tier]++;
  const schoolGoal = plan.schools_goal;
  const schoolMs: Milestone[] = [
    { label: `${Math.ceil(schoolGoal / 2)} schools researched`, date: addMonths(submit, -9), met: inPlay.length >= Math.ceil(schoolGoal / 2) },
    {
      label: `${schoolGoal} on the list, with reach, target and likely`,
      date: addMonths(submit, -3),
      met: inPlay.length >= schoolGoal && tiers.reach > 0 && tiers.target > 0 && tiers.likely > 0,
    },
    { label: `${schoolGoal} marked Applying`, date: addMonths(submit, -1), met: applying.length >= schoolGoal },
  ];
  const nextSchool = schoolMs.find((m) => !m.met);
  const score = plan.mcat_score ?? lastPractice?.score ?? null;
  const above = score ? inPlay.filter((s) => s.median_mcat !== null && s.median_mcat > score + 2) : [];
  const decided = schools.filter((s) => FINAL_SCHOOL_STATUSES.includes(s.status) && s.status !== "not_applying");
  const schoolsTrack: Track = {
    key: "schools",
    title: "School list",
    href: "/schools",
    headline: `${inPlay.length} ${inPlay.length === 1 ? "school" : "schools"}`,
    sub: `${applying.length} applying · goal ${schoolGoal}`,
    progress: inPlay.length / schoolGoal,
    status: inPlay.length === 0 ? "todo" : fromMilestones(schoolMs, today),
    next:
      inPlay.length === 0
        ? "Add the first schools you're considering."
        : nextSchool
          ? `${nextSchool.label} by ${niceDate(nextSchool.date)}.`
          : "List is final.",
    milestones: schoolMs,
    lines: [`Reach ${tiers.reach} · Target ${tiers.target} · Likely ${tiers.likely}`],
  };
  if (score && above.length)
    schoolsTrack.lines.push(`${above.length} with a median MCAT more than 2 above your ${plan.mcat_score !== null ? "score" : "latest practice"}`);
  if (decided.length) schoolsTrack.lines.push(`${decided.length} decided`);

  // ── Deadlines ───────────────────────────────────────────
  const overdue = upcoming.filter((i) => i.urgency === "overdue");
  const soon = upcoming.filter((i) => i.urgency !== "overdue");
  const deadlines: Track = {
    key: "deadlines",
    title: "Deadlines",
    href: "/timeline",
    headline: overdue.length ? `${overdue.length} overdue` : `${soon.length} in 60 days`,
    sub: soon[0] ? `Next: ${soon[0].title}, ${niceDate(soon[0].date, { month: "short", day: "numeric" })}` : "Nothing in the next 60 days",
    progress: null,
    status: overdue.length ? "behind" : upcoming.length ? "on_track" : "todo",
    next: overdue.length
      ? `Deal with ${overdue.length === 1 ? `"${overdue[0].title}"` : "the overdue items"} first.`
      : upcoming.length
        ? "Nothing overdue."
        : "Add your deadlines (MCAT registration, letters, AMCAS) on the Timeline.",
    milestones: [],
    lines: [],
  };

  return {
    today,
    submit,
    submitIsDefault: !settings.submit_target,
    weeksLeft: Math.floor(weeksLeft),
    tracks: [mcat, clinical, storiesTrack, schoolsTrack, deadlines],
    upcoming,
    missingCompetencies,
    clinicalIsDefault: !clinicalGoal,
    study: process.env.PREMED_STUDY_DATABASE_URL ? { ok: !!study, url: study?.url ?? STUDY_SITE, summary: study } : null,
  };
}
