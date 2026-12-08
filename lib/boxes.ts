// The dashboard's box catalog and default layouts. Client-safe.
import type { FeatureId } from "./features";

export const COLS = 24;
export const ROWS = 16;

export type BoxView = "coming" | "attention" | "countdown" | "hours" | "quicklog" | "notes" | "prompt" | "programs";
export type Box = { id: string; view: BoxView; x: number; y: number; w: number; h: number; opt?: string };

export const BOX_VIEWS: { view: BoxView; label: string; feature?: FeatureId }[] = [
  { view: "attention", label: "Needs attention" },
  { view: "coming", label: "Coming up" },
  { view: "countdown", label: "Countdown" },
  { view: "hours", label: "Hours", feature: "experiences" },
  { view: "quicklog", label: "Quick log", feature: "experiences" },
  { view: "notes", label: "Recent notes", feature: "workshop" },
  { view: "prompt", label: "Reflection prompt", feature: "prompts" },
  { view: "programs", label: "Programs", feature: "programs" },
];

export function boxLabel(v: string): string {
  return BOX_VIEWS.find((b) => b.view === v)?.label ?? v;
}

export const DEFAULT_LAYOUT: Box[] = [
  { id: "b1", view: "attention", x: 0, y: 0, w: 15, h: 4 },
  { id: "b2", view: "countdown", x: 15, y: 0, w: 9, h: 4 },
  { id: "b3", view: "coming", x: 0, y: 4, w: 9, h: 12, opt: "30" },
  { id: "b4", view: "hours", x: 9, y: 4, w: 8, h: 12 },
  { id: "b5", view: "quicklog", x: 17, y: 4, w: 7, h: 5 },
  { id: "b6", view: "notes", x: 17, y: 9, w: 7, h: 7 },
];

export const DEFAULT_PHONE_BOXES: BoxView[] = ["attention", "coming", "quicklog", "hours"];
