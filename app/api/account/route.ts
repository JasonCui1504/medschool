import { setPassword, validateCredentials } from "@/lib/auth";
import { bad, body, route } from "@/lib/route";

// Change password.
export const POST = route(async (request, _p, user) => {
  const b = await body(request);
  if (typeof b.current !== "string" || !(await validateCredentials(user, b.current))) throw bad("Your current password isn't right.");
  if (typeof b.next !== "string" || b.next.length < 8) throw bad("Use a new password of at least 8 characters.");
  await setPassword(user, b.next);
  return { ok: true };
});
