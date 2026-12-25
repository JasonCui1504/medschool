// Shared shapes passed from the server to client components. Client-safe.
import type { Features } from "./features";
import type { Category, GroupKey } from "./lists";

export type Link = { label: string; url: string };
export type Countdown = { label: string; date: string };
export type HoursGoal = { group: GroupKey; target_hours: number; by_date: string | null };
export type McatScore = { date: string; score: number; label: string };
/** Targets and MCAT scores for the Path tab. */
export type PathPlan = {
  mcat_goal: number | null;
  /** The real score, once it's back. */
  mcat_score: number | null;
  mcat_practice: McatScore[];
  stories_goal: number;
  schools_goal: number;
};

export type Settings = {
  time_zone: string;
  features: Features;
  cycle_year: number | null;
  submit_target: string | null;
  mcat_date: string | null;
  countdowns: Countdown[];
  hours_goals: HoursGoal[];
  path: PathPlan;
  categories: Category[];
  competencies: string[];
  themes: string[];
  deadline_categories: string[];
};

export type Experience = {
  id: number;
  title: string;
  organization: string;
  category: string;
  clinical: boolean;
  patient_contact: string;
  shadowing_specialty: string;
  shadowing_degree: string;
  city: string;
  state: string;
  country: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  typical_hours_per_week: number | null;
  anticipated_end_date: string | null;
  contact_name: string;
  contact_title: string;
  contact_email: string;
  contact_phone: string;
  summary: string;
  meaningful_candidate: boolean;
  color: string;
  links: Link[];
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

/** An experience with totals computed from its hour logs. */
export type ExperienceRow = Experience & {
  total_hours: number;
  hours_30d: number;
  last_logged: string | null;
};

export type HourLog = { id: number; experience_id: number; date: string; hours: number; note: string; source: string };

export type Note = {
  id: number;
  kind: string;
  title: string;
  body: string;
  date: string;
  experience_id: number | null;
  competencies: string[];
  themes: string[];
  uses: string[];
  strength: string;
  pinned: boolean;
  created_at: string;
};

export type Program = {
  id: number;
  name: string;
  type: string;
  organization: string;
  url: string;
  portal_url: string;
  status: string;
  priority: number;
  term: string;
  fee: number | null;
  decision_date: string | null;
  notes: string;
  archived_at: string | null;
};

export type ChecklistItem = {
  id: number;
  parent_type: string;
  parent_id: number;
  label: string;
  due_date: string | null;
  done_at: string | null;
  link: string;
  sort: number;
};

/** A program with its checklist progress and next open item. */
export type ProgramRow = Program & { done: number; total: number; next: ChecklistItem | null };

export type Deadline = {
  id: number;
  title: string;
  date: string;
  time: string | null;
  kind: string;
  category: string;
  program_id: number | null;
  done_at: string | null;
  remind: number[];
  link: string;
  plan_key: string | null;
  notes: string;
};

export type Urgency = "overdue" | "soon" | "week" | "later" | "done";

/** One dated thing from anywhere in the app (lib/timeline.ts). */
export type TimelineItem = {
  /** Unique across sources, e.g. "deadline:3", "check:12", "decision:2", "countdown:submit". */
  id: string;
  source: "deadline" | "plan" | "program" | "school" | "countdown";
  title: string;
  date: string;
  time?: string | null;
  done: boolean;
  /** Whether it can be checked off from a list (deadlines and checklist items). */
  checkable: boolean;
  href: string;
  urgency: Urgency;
  category?: string;
};

export type GroupTotal = { group: GroupKey; label: string; hours: number; goal: HoursGoal | null; perWeekNeeded: number | null };

/** Small lists used by Quick capture and ⌘K on every page. */
export type CaptureData = {
  experiences: { id: number; title: string; color: string; status: string }[];
  programs: { id: number; name: string }[];
  schools: { id: number; name: string }[];
  today: string;
};

export type School = {
  id: number;
  name: string;
  degree: string;
  city: string;
  state: string;
  ownership: string;
  tier: string;
  status: string;
  /** Whether it's on the final list you're applying to. */
  applying: boolean;
  url: string;
  portal_url: string;
  median_gpa: number | null;
  median_mcat: number | null;
  class_size: number | null;
  /** Percent, e.g. 3.5. */
  acceptance_rate: number | null;
  /** Percent of matriculants who are in-state. */
  in_state_pct: number | null;
  oos_friendly: string;
  tuition_in_state: number | null;
  tuition_out_state: number | null;
  cost_of_attendance: number | null;
  secondary_fee: number | null;
  casper: boolean;
  preview: boolean;
  letters_required: string;
  prereqs: string;
  interview_format: string;
  curriculum: string;
  grading: string;
  mission: string;
  why_us: string;
  pros: string;
  cons: string;
  contacts: string;
  primary_deadline: string | null;
  primary_submitted_on: string | null;
  secondary_received_on: string | null;
  secondary_due: string | null;
  secondary_submitted_on: string | null;
  interview_date: string | null;
  decision_date: string | null;
  notes: string;
  archived_at: string | null;
  updated_at: string;
};
