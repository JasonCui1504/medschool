// Seeded, editable lists and fixed enums. Client-safe (no database imports).
// The editable ones (categories, competencies, themes, deadline categories)
// are copied into settings on first use and edited in Settings → Lists.

export const GROUPS = [
  { key: "clinical", label: "Clinical" },
  { key: "shadowing", label: "Shadowing" },
  { key: "volunteering", label: "Volunteering (non-clinical)" },
  { key: "research", label: "Research" },
  { key: "leadership", label: "Leadership/Teaching" },
  { key: "other", label: "Other" },
] as const;
export type GroupKey = (typeof GROUPS)[number]["key"];

export function groupLabel(key: string): string {
  return GROUPS.find((g) => g.key === key)?.label ?? key;
}

export type Category = { key: string; label: string; short: string; clinical: boolean; color: string; group: GroupKey };

// AMCAS Work/Activities experience types. Verify against the current AMCAS
// instructions when the cycle opens; the list is editable in Settings.
export const DEFAULT_CATEGORIES: Category[] = [
  { key: "artistic", label: "Artistic Endeavors", short: "Artistic", clinical: false, color: "#a78bfa", group: "other" },
  { key: "cs_clinical", label: "Community Service/Volunteer – Medical/Clinical", short: "Clinical (volunteer)", clinical: true, color: "#5fb07a", group: "clinical" },
  { key: "cs_nonclinical", label: "Community Service/Volunteer – Not Medical/Clinical", short: "Volunteer", clinical: false, color: "#60a5fa", group: "volunteering" },
  { key: "conferences", label: "Conferences Attended", short: "Conference", clinical: false, color: "#94a3b8", group: "other" },
  { key: "extracurricular", label: "Extracurricular Activities", short: "Extracurricular", clinical: false, color: "#f472b6", group: "other" },
  { key: "hobbies", label: "Hobbies", short: "Hobby", clinical: false, color: "#c084fc", group: "other" },
  { key: "honors", label: "Honors/Awards/Recognitions", short: "Honor", clinical: false, color: "#facc15", group: "other" },
  { key: "athletics", label: "Intercollegiate Athletics", short: "Athletics", clinical: false, color: "#fb923c", group: "other" },
  { key: "leadership", label: "Leadership – Not Listed Elsewhere", short: "Leadership", clinical: false, color: "#f59e0b", group: "leadership" },
  { key: "military", label: "Military Service", short: "Military", clinical: false, color: "#84cc16", group: "other" },
  { key: "paid_clinical", label: "Paid Employment – Medical/Clinical", short: "Clinical (paid)", clinical: true, color: "#34d399", group: "clinical" },
  { key: "paid_nonclinical", label: "Paid Employment – Not Medical/Clinical", short: "Job", clinical: false, color: "#a3a3a3", group: "other" },
  { key: "shadowing", label: "Physician Shadowing/Clinical Observation", short: "Shadowing", clinical: false, color: "#2dd4bf", group: "shadowing" },
  { key: "presentations", label: "Presentations/Posters", short: "Presentation", clinical: false, color: "#818cf8", group: "research" },
  { key: "publications", label: "Publications", short: "Publication", clinical: false, color: "#6366f1", group: "research" },
  { key: "research", label: "Research/Lab", short: "Research", clinical: false, color: "#38bdf8", group: "research" },
  { key: "advocacy", label: "Social Justice/Advocacy", short: "Advocacy", clinical: false, color: "#fb7185", group: "volunteering" },
  { key: "teaching", label: "Teaching/Tutoring/Teaching Assistant", short: "Teaching", clinical: false, color: "#fbbf24", group: "leadership" },
  { key: "other", label: "Other", short: "Other", clinical: false, color: "#8aa498", group: "other" },
];

// AAMC premed competencies. Verify the current list on the AAMC site; editable.
export const DEFAULT_COMPETENCIES = [
  "Commitment to Learning and Growth",
  "Cultural Awareness",
  "Cultural Humility",
  "Empathy and Compassion",
  "Ethical Responsibility to Self and Others",
  "Interpersonal Skills",
  "Oral Communication",
  "Reliability and Dependability",
  "Resilience and Adaptability",
  "Service Orientation",
  "Teamwork and Collaboration",
  "Critical Thinking",
  "Quantitative Reasoning",
  "Scientific Inquiry",
  "Written Communication",
  "Human Behavior",
  "Living Systems",
];

export const DEFAULT_THEMES = ["why medicine", "failure", "teamwork", "underserved", "leadership", "identity", "patient story", "growth"];

export const DEFAULT_DEADLINE_CATEGORIES = ["AMCAS", "MCAT", "Letters", "Courses", "Certifications", "Programs", "Other"];

export const REFLECTION_PROMPTS = [
  "A patient interaction you keep thinking about?",
  "When were you wrong this month?",
  "What surprised you about how care is delivered?",
  "Who did you see doing their job really well, and what did they do?",
  "What did you do today that you couldn't have done a year ago?",
  "A moment you felt out of your depth. What did you do next?",
  "What frustrated you about the system this week?",
  "When did you see someone's dignity protected — or not?",
  "What's a question you couldn't answer for someone?",
  "Something a patient or client said that stuck with you?",
  "When did a team work well together? What made it work?",
  "When did a team struggle? What would you change?",
  "What did you learn about a community different from your own?",
  "What made you more sure about medicine lately? Less sure?",
  "A time you had to deliver or watch someone deliver hard news?",
  "What did you notice that others seemed to miss?",
  "Where did you see a barrier to care (cost, language, transport…)?",
  "Who have you mentored or taught recently? What did it teach you?",
  "A mistake you made and what you did about it?",
  "What part of your experiences energizes you most?",
  "What would you tell yourself on your first day there?",
  "When did you advocate for someone?",
  "A time you had to adapt quickly. What changed?",
  "What did a physician do that you'd want to copy — or avoid?",
  "What did research teach you about uncertainty?",
  "When did you feel most useful this week?",
  "A cultural assumption you had that turned out wrong?",
  "What's something you're proud of that nobody saw?",
  "How did you take care of yourself during a hard stretch?",
  "If you had to explain why medicine in one story, which one?",
];

export const NOTE_KINDS = [
  { key: "reflection", label: "Reflection" },
  { key: "idea", label: "Idea" },
  { key: "note", label: "Note" },
  { key: "question", label: "Question" },
  { key: "quote", label: "Quote" },
] as const;

export const NOTE_USES = [
  { key: "personal_statement", label: "Personal statement" },
  { key: "meaningful", label: "Meaningful experiences" },
  { key: "secondary", label: "Secondaries" },
  { key: "interview", label: "Interviews" },
  { key: "program_app", label: "Program applications" },
] as const;

export const STRENGTHS = [
  { key: "raw", label: "Raw" },
  { key: "developing", label: "Developing" },
  { key: "strong", label: "Strong" },
] as const;

export const EXPERIENCE_STATUSES = [
  { key: "planned", label: "Planned" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "ended", label: "Ended" },
] as const;

export const PATIENT_CONTACT = [
  { key: "direct", label: "Direct" },
  { key: "indirect", label: "Indirect" },
  { key: "none", label: "None" },
] as const;

export const PROGRAM_TYPES = [
  { key: "postbac", label: "Post-bacc" },
  { key: "summer", label: "Summer program" },
  { key: "research", label: "Research" },
  { key: "scholarship", label: "Scholarship" },
  { key: "job", label: "Job" },
  { key: "volunteer", label: "Volunteer" },
  { key: "med_school", label: "Medical school" },
  { key: "other", label: "Other" },
] as const;

export const PROGRAM_STATUSES = [
  { key: "researching", label: "Researching", stage: "Researching" },
  { key: "planning", label: "Planning", stage: "Planning" },
  { key: "in_progress", label: "In progress", stage: "In progress" },
  { key: "submitted", label: "Submitted", stage: "Submitted" },
  { key: "interview", label: "Interview", stage: "Submitted" },
  { key: "accepted", label: "Accepted", stage: "Decision" },
  { key: "waitlisted", label: "Waitlisted", stage: "Decision" },
  { key: "rejected", label: "Rejected", stage: "Decision" },
  { key: "withdrawn", label: "Withdrawn", stage: "Decision" },
  { key: "enrolled", label: "Enrolled", stage: "Decision" },
] as const;
export const PROGRAM_STAGES = ["Researching", "Planning", "In progress", "Submitted", "Decision"] as const;
export const FINAL_PROGRAM_STATUSES = ["accepted", "rejected", "withdrawn", "enrolled"];

export const DEADLINE_KINDS = [
  { key: "deadline", label: "Deadline" },
  { key: "milestone", label: "Milestone" },
  { key: "event", label: "Event" },
  { key: "reminder", label: "Reminder" },
] as const;

/** Checklist templates for a new program. Generic steps only; edit them for the real requirements. */
export const PROGRAM_TEMPLATES: { key: string; label: string; type: string; items: string[] }[] = [
  { key: "blank", label: "Blank", type: "other", items: [] },
  {
    key: "postbac",
    label: "Post-bacc / premed program",
    type: "postbac",
    items: ["Application form", "Transcript(s) requested", "Statement / essay (link)", "Resume / CV", "Recommendation(s)", "Pay application fee", "Interview"],
  },
  {
    key: "summer",
    label: "Summer research program",
    type: "summer",
    items: ["Application form", "Transcript(s)", "Personal statement (link)", "Resume / CV", "Recommendation(s)", "Interview"],
  },
  { key: "scholarship", label: "Scholarship", type: "scholarship", items: ["Application form", "Essay (link)", "Transcript", "Recommendation(s)"] },
  { key: "job", label: "Job", type: "job", items: ["Resume / CV", "Cover letter (link)", "Application submitted", "Interview", "References"] },
];

export function label<T extends readonly { key: string; label: string }[]>(list: T, key: string | null | undefined): string {
  return list.find((x) => x.key === key)?.label ?? key ?? "";
}

export const SCHOOL_STATUSES = [
  { key: "researching", label: "Researching", stage: "Considering" },
  { key: "on_list", label: "On my list", stage: "Considering" },
  { key: "primary_submitted", label: "Primary submitted", stage: "Applied" },
  { key: "secondary_received", label: "Secondary received", stage: "Applied" },
  { key: "secondary_submitted", label: "Secondary submitted", stage: "Applied" },
  { key: "complete", label: "Application complete", stage: "Applied" },
  { key: "interview_invite", label: "Interview invite", stage: "Interview" },
  { key: "interviewed", label: "Interviewed", stage: "Interview" },
  { key: "accepted", label: "Accepted", stage: "Decision" },
  { key: "waitlisted", label: "Waitlisted", stage: "Decision" },
  { key: "rejected", label: "Rejected", stage: "Decision" },
  { key: "withdrawn", label: "Withdrawn", stage: "Decision" },
  { key: "matriculating", label: "Matriculating", stage: "Decision" },
  { key: "not_applying", label: "Not applying", stage: "Not applying" },
] as const;
export const SCHOOL_STAGES = ["Considering", "Applied", "Interview", "Decision", "Not applying"] as const;
export const FINAL_SCHOOL_STATUSES = ["accepted", "rejected", "withdrawn", "matriculating", "not_applying"];

export const SCHOOL_TIERS = [
  { key: "reach", label: "Reach" },
  { key: "target", label: "Target" },
  { key: "likely", label: "Likely" },
] as const;

export const SCHOOL_DEGREES = [
  { key: "MD", label: "MD" },
  { key: "DO", label: "DO" },
  { key: "MD/PhD", label: "MD/PhD" },
] as const;

export const SCHOOL_OWNERSHIP = [
  { key: "public", label: "Public" },
  { key: "private", label: "Private" },
] as const;

export const OOS_FRIENDLINESS = [
  { key: "friendly", label: "OOS-friendly" },
  { key: "neutral", label: "Neutral" },
  { key: "unfriendly", label: "Favors in-state" },
  { key: "in_state", label: "I'm in-state" },
] as const;

export const INTERVIEW_FORMATS = [
  { key: "mmi", label: "MMI" },
  { key: "traditional", label: "Traditional" },
  { key: "mixed", label: "Mixed" },
  { key: "virtual_mmi", label: "Virtual MMI" },
  { key: "virtual", label: "Virtual traditional" },
] as const;
