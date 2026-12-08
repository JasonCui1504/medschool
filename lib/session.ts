import { createHmac, timingSafeEqual } from "crypto";

// Signed session cookies, with no database access, so proxy.ts can use it too.
// A session is "username:expires:hmac", signed with PREMED_SESSION_SECRET.

export const SESSION_COOKIE = "premed_session";
export const MAX_AGE_S = 60 * 60 * 24 * 180;

export function secret(): string | null {
  return process.env.PREMED_SESSION_SECRET || null;
}

export function sign(payload: string): string {
  return createHmac("sha256", secret() ?? "").update(payload).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

export function createSessionToken(username: string): string {
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE_S;
  const payload = `${username}:${expires}`;
  return `${payload}:${sign(payload)}`;
}

/** The signed-in username, or null for a missing, forged or expired session. */
export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !secret()) return null;
  const parts = token.split(":");
  if (parts.length !== 3) return null;
  const [username, expires, sig] = parts;
  if (!/^[0-9a-f]+$/.test(sig) || !safeEqualHex(sign(`${username}:${expires}`), sig)) return null;
  if (Number(expires) < Math.floor(Date.now() / 1000)) return null;
  return username;
}

export function sessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; Max-Age=${MAX_AGE_S}; SameSite=Lax${process.env.VERCEL ? "; Secure" : ""}`;
}

export function clearCookieHeader(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax`;
}
