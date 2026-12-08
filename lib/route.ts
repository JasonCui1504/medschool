import "server-only";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./session";
import { isDate } from "./time";

/** Thrown inside a handler to answer with that status and message. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export const bad = (message: string) => new HttpError(400, message);

type Ctx<P> = { params: Promise<P> };

/** Wraps an API handler: signed-in only, JSON errors, `params` resolved. */
export function route<P = Record<string, never>>(handler: (request: NextRequest, params: P, user: string) => Promise<unknown>) {
  return async (request: NextRequest, ctx: Ctx<P>): Promise<Response> => {
    const user = verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    try {
      const out = await handler(request, await ctx.params, user);
      return out instanceof Response ? out : Response.json(out ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      console.error(err);
      return Response.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}

export async function body(request: NextRequest): Promise<Record<string, unknown>> {
  const b = await request.json().catch(() => null);
  if (!b || typeof b !== "object" || Array.isArray(b)) throw bad("Expected a JSON object");
  return b as Record<string, unknown>;
}

export function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v.trim() : fallback;
}

/** Text with a length cap. */
export function text(v: unknown, max = 5000): string {
  return str(v).slice(0, max);
}

export function num(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

export function date(v: unknown): string | null {
  return isDate(v) ? v : null;
}

export function bool(v: unknown): number {
  return v ? 1 : 0;
}

export function oneOf<T extends string>(v: unknown, keys: readonly T[], fallback: T): T {
  return keys.includes(v as T) ? (v as T) : fallback;
}

export function json(v: unknown): string {
  return JSON.stringify(Array.isArray(v) ? v : []);
}

export function strArray(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean))] : [];
}

export function id(v: unknown): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, "Not found");
  return n;
}

/**
 * Builds "SET a = ?, b = ?" from the keys present in a patch body. `fields`
 * maps each allowed key to a cleaner; keys not in the body are left alone.
 */
export function patchSql(b: Record<string, unknown>, fields: Record<string, (v: unknown) => string | number | null>) {
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  for (const [k, clean] of Object.entries(fields)) {
    if (!(k in b)) continue;
    sets.push(`${k} = ?`);
    args.push(clean(b[k]));
  }
  sets.push("updated_at = ?");
  args.push(new Date().toISOString());
  return { sets: sets.join(", "), args };
}
