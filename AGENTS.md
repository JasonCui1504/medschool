# Premed HQ · medschool.jascui.com

Single-user Next.js 16 app (React 19, Tailwind 4, libSQL/Turso) for med school application logistics.
The full spec is `docs/premed-hq-spec.md`; Phase 0 and Phase 1 are built, plus the Schools tab (list + per-school details and notes; no GPA calculator yet) and the Path tab (`lib/path.ts`: on-track checks against the submit date).

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices. (Middleware is now `proxy.ts`.)

## Layout

- `proxy.ts` puts everything behind the login; pages also call `requireUser`/`gate`, API routes use `route()` from `lib/route.ts`.
- `lib/db.ts` creates every table on first use. Settings are key → JSON in `settings` (`lib/settings.ts`).
- `lib/timeline.ts` `timelineItems()` is the one source for dated items (dashboard, Timeline tab, later the cron).
- `lib/study.ts` reads the Study app's database (read-only, cached 5 min); everything falls back when it's not set up.
- Totals are always computed from `hour_logs`, never stored.
- Reference repos for look and code: JasonCui1504/study (look, features) and JasonCui1504/tasks (auth, push).
