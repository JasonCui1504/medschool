import "server-only";
import { createHash, randomBytes, scryptSync } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, run } from "./db";
import { safeEqualHex, secret, SESSION_COOKIE, verifySessionToken } from "./session";

// Username + password login, the same scheme as tasks.jascui.com and
// study.jascui.com. The one login lives in the users table (scrypt
// "salt:hash"). Until it exists, /login offers "Create your account", guarded
// by PREMED_SETUP_CODE so only you can claim it.

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export async function validateCredentials(username: string, password: string): Promise<boolean> {
  const db = await getDb();
  const rs = await db.execute({ sql: "SELECT hash FROM users WHERE username = ?", args: [username] });
  if (!rs.rows.length) return false;
  const [salt, hash] = String(rs.rows[0].hash).split(":");
  if (!salt || !hash) return false;
  try {
    return safeEqualHex(scryptSync(password, salt, 64).toString("hex"), hash);
  } catch {
    return false;
  }
}

export async function setPassword(username: string, password: string) {
  await run("UPDATE users SET hash = ?, updated_at = ? WHERE username = ?", [hashPassword(password), new Date().toISOString(), username]);
}

export type SetupState = { state: "open" | "has_account" | "no_code" | "no_secret" } | { state: "db_error"; detail: string };

/** Where first-run setup stands, so a misconfigured deploy says what's wrong on the sign-in page. */
export async function setupState(): Promise<SetupState> {
  if (!process.env.PREMED_DATABASE_URL && process.env.VERCEL) {
    return { state: "db_error", detail: "PREMED_DATABASE_URL isn't set for this deployment." };
  }
  try {
    const db = await getDb();
    const rs = await db.execute("SELECT 1 FROM users LIMIT 1");
    if (rs.rows.length) return { state: secret() ? "has_account" : "no_secret" };
  } catch (err) {
    console.error("Premed setup: database check failed", err);
    const msg = err instanceof Error ? err.message : String(err);
    const detail = /401|403|unauthori[sz]ed|forbidden|jwt|token/i.test(msg)
      ? "The database rejected the token. Check PREMED_DATABASE_AUTH_TOKEN (a read & write token for this database)."
      : /url|scheme|invalid|ENOTFOUND|getaddrinfo|404/i.test(msg)
        ? "The database address didn't work. Check PREMED_DATABASE_URL (it starts with libsql://)."
        : "Couldn't reach the database. Check PREMED_DATABASE_URL and PREMED_DATABASE_AUTH_TOKEN.";
    return { state: "db_error", detail };
  }
  if (!secret()) return { state: "no_secret" };
  if (!process.env.PREMED_SETUP_CODE) return { state: "no_code" };
  return { state: "open" };
}

export function validSetupCode(code: string): boolean {
  const expected = process.env.PREMED_SETUP_CODE;
  if (!expected) return false;
  const digest = (v: string) => createHash("sha256").update(v.trim()).digest("hex");
  return safeEqualHex(digest(code), digest(expected));
}

/** Stores the first login, only if none exists yet (so two racing setups can't both win). */
export async function createFirstUser(username: string, password: string): Promise<boolean> {
  const db = await getDb();
  const rs = await db.execute({
    sql: "INSERT INTO users (username, hash) SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM users)",
    args: [username, hashPassword(password)],
  });
  return rs.rowsAffected === 1;
}

/** For pages: the signed-in username; sends anyone else to the login page. */
export async function requireUser(): Promise<string> {
  const store = await cookies();
  const user = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  return user;
}
