import { NextRequest } from "next/server";
import { createFirstUser, setupState, validSetupCode } from "@/lib/auth";
import { createSessionToken, sessionCookieHeader } from "@/lib/session";

// First-run setup: creates the one login, if none exists yet and the setup code matches.
let failures = 0;

export async function POST(request: NextRequest) {
  if ((await setupState()).state !== "open") return Response.json({ error: "Setup is closed." }, { status: 403 });
  if (failures > 20) return Response.json({ error: "Too many attempts." }, { status: 429 });
  const { code, username, password } = await request.json().catch(() => ({}));
  if (typeof code !== "string" || !validSetupCode(code)) {
    failures++;
    return Response.json({ error: "That setup code isn't right." }, { status: 403 });
  }
  const user = typeof username === "string" ? username.trim().toLowerCase() : "";
  if (!/^[a-z0-9._-]{2,40}$/.test(user)) return Response.json({ error: "Use 2–40 letters, numbers, dots, dashes or underscores for the username." }, { status: 400 });
  if (typeof password !== "string" || password.length < 8) return Response.json({ error: "Use a password of at least 8 characters." }, { status: 400 });
  if (!(await createFirstUser(user, password))) return Response.json({ error: "An account already exists." }, { status: 409 });
  const res = Response.json({ ok: true });
  res.headers.set("Set-Cookie", sessionCookieHeader(createSessionToken(user)));
  return res;
}
