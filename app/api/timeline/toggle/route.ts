import { run } from "@/lib/db";
import { bad, body, route } from "@/lib/route";

// Check off (or un-check) a timeline item by its id: "deadline:3" or "check:12".
export const POST = route(async (request) => {
  const b = await body(request);
  const m = typeof b.id === "string" ? /^(deadline|check):(\d+)$/.exec(b.id) : null;
  if (!m) throw bad("That item can't be checked off here.");
  const table = m[1] === "deadline" ? "deadlines" : "checklist_items";
  const now = new Date().toISOString();
  await run(`UPDATE ${table} SET done_at = ?, updated_at = ? WHERE id = ?`, [b.done ? now : null, now, Number(m[2])]);
  return { ok: true };
});
