import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/session";

// Everything is behind the login except the sign-in page, the auth endpoints
// and the files a phone needs to install the app. Pages also check the session
// themselves (lib/auth.ts requireUser) and API routes do (lib/route.ts).
const PUBLIC = ["/login", "/api/auth", "/api/setup", "/manifest.webmanifest", "/icon", "/apple-icon", "/icons/"];

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PUBLIC.some((p) => path === p || path.startsWith(p.endsWith("/") ? p : p + "/") || path.startsWith(p + "."))) {
    return NextResponse.next();
  }
  if (verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (path.startsWith("/api/")) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL("/login", request.url);
  if (path !== "/") url.searchParams.set("next", path + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
