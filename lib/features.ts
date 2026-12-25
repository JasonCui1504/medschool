// Every part of the app that can be switched on or off in Settings → Features.
// Client-safe. Turning a feature off hides its tab and its dashboard section, and its
// pages send you to Settings; it never deletes data. "later" features belong
// to later build phases and stay off (and can't be turned on) until built.

export const FEATURES = [
  { id: "path", label: "Path", desc: "MCAT, clinical hours, stories, schools and deadlines checked against your submit date.", later: false },
  { id: "experiences", label: "Experiences", desc: "Activities and the hours log.", later: false },
  { id: "workshop", label: "Workshop", desc: "Reflections, notes and essay ideas.", later: false },
  { id: "programs", label: "Programs", desc: "Anything you apply to, with checklists.", later: false },
  { id: "timeline", label: "Timeline", desc: "Every dated item in one list.", later: false },
  { id: "prompts", label: "Reflection prompts", desc: "A rotating reflection question above the Workshop's capture box.", later: false },
  { id: "reflect_after_log", label: "Reflect after logging hours", desc: "After logging hours, ask “Anything stick with you today?”.", later: false },
  { id: "letters", label: "Letters", desc: "Letter writers and letter status.", later: true },
  { id: "schools", label: "Schools", desc: "Medical schools you're considering, with stats, costs, dates and notes.", later: false },
  { id: "secondaries", label: "Secondaries", desc: "Secondary prompts and submission tracking.", later: true },
  { id: "interviews", label: "Interviews", desc: "Interview logistics and practice.", later: true },
] as const;

export type FeatureId = (typeof FEATURES)[number]["id"];
export type Features = Record<FeatureId, boolean>;

export function cleanFeatures(v: unknown): Features {
  const src = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return Object.fromEntries(
    FEATURES.map((f) => [f.id, f.later ? false : typeof src[f.id] === "boolean" ? src[f.id] : true])
  ) as Features;
}
