import { REFLECTION_PROMPTS } from "./lists";
import { daysBetween } from "./time";

/** Today's rotating reflection question (changes daily). */
export function promptIndexFor(today: string): number {
  return ((daysBetween("2026-01-01", today) % REFLECTION_PROMPTS.length) + REFLECTION_PROMPTS.length) % REFLECTION_PROMPTS.length;
}
