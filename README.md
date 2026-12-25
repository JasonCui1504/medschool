# Premed HQ · medschool.jascui.com

A private, single-user web app for the logistics of applying to medical school: experiences and hours, reflections
and essay ideas, programs (starting with the Harvard Extension School Premedical Program) and every deadline, on one
simple dashboard. Same stack and look as study.jascui.com and tasks.jascui.com: Next.js 16, Tailwind 4,
libSQL/Turso, Vercel. The full spec is [`docs/premed-hq-spec.md`](docs/premed-hq-spec.md).

## What's built (Phase 0 + Phase 1)

- **Login.** Username + password (scrypt), 180-day signed session cookie. Every page and API route is behind it
  (`proxy.ts`). The first visit to `/login` offers "Create your account" with the setup code.
- **Dashboard (`/`).** Desktop: three columns, nothing to set up: **Timeline** (next 60 days plus anything
  overdue), **Schools** (the ones still in play), **Hours** (goal bars and active experiences with a Log button).
  Phone: big buttons to **Log hours**, add a **Workshop idea**, or record **Program progress** (tick off steps, change
  status, add a dated note), then a short "Coming up" list.
- **Path (`/path`).** One page that says whether you're on track to submit by your target (default June 1, 2028):
  MCAT (test date, practice scores, real score, goal), clinical hours (pace over the last 30 days vs. the pace
  needed), stories (Workshop reflections, Strong count, competencies covered), school list (count, tier mix,
  marked Applying) and deadlines (overdue, next 60 days). Each part shows On track / Behind / Not started and the
  next step, plus a dated roadmap of checkpoints. Targets are editable on the page. **Linked to Study**
  (optional, `PREMED_STUDY_DATABASE_URL` with a read-only token): the MCAT test date, full-lengths, projected score
  and weekly study hours come from study.jascui.com instead of being typed in (`lib/study.ts`).
- **Backups.** Weekly automatic backup of Premed HQ and Study to a private GitHub repo, plus Turso's own restore and
  manual export: see [`docs/backups.md`](docs/backups.md) (`scripts/backup.mjs`).
- **Quick capture.** "+ Log" in the header, the phone's + button, or ⌘K / Ctrl+K: log hours (then "Anything stick
  with you today?" saves a reflection), new note, program progress, new deadline, or jump to any page/experience/program.
- **Experiences.** Grouped by Clinical / Shadowing / Volunteering / Research / Leadership / Other with totals and goal
  progress. Detail page with stats (total, this month, avg/week, projected at your submit target), editable hour log,
  **Add past hours** (backfill a date range by hours/week or a total, previewed first), linked notes. **AMCAS sheet**
  (`/experiences/amcas`) flags missing fields, printable.
- **Workshop.** Capture box with kinds (Reflection / Idea / Note / Question / Quote), Enter to save, a rotating
  reflection prompt, filters (kind, experience, competency, theme, use, strength, search), inline editing with
  competencies, themes, uses, strength and pin, and a competency coverage panel.
- **Programs.** Grouped by stage; templates (post-bacc, summer research, scholarship, job) pre-fill a generic
  checklist you edit; checklist with due dates, links, reorder; status, fee, term, decision date, notes.
- **Schools.** Medical schools you're considering, grouped Considering / Applied / Interview / Decision, with
  search, tier and "applying only" filters, sorting, and totals (count, reach/target/likely, secondary fees). Each
  school has degree, location, public/private, class size, median GPA/MCAT, acceptance rate, in-state %, OOS
  friendliness, tuition (in/out-of-state), cost of attendance, secondary fee, CASPer/PREview, letters, prereqs,
  interview format, curriculum, grading, mission, why-this-school, pros/cons, contacts, application dates (which show
  on the Timeline and dashboard) and a general notes section that saves as you type.
- **Timeline.** Every dated item (deadlines, program steps, decision dates, targets) grouped Overdue / This week /
  Next 30 days / Later / Done; check off, filter, add and edit deadlines.
- **Settings.** Goals (cycle year, submit target, MCAT date, countdowns, hours goals), Features (on/off), Lists (AMCAS categories, competencies, themes, deadline categories — all editable),
  Data (export everything as JSON, experiences/hours CSV, import into an empty database), Account (password, time zone).
- Installable to the iPhone home screen (manifest + icons).

Seeded: AMCAS experience categories, AAMC competencies, 30 reflection prompts. No fake sample data.

**Not yet (later phases):** Letters, push reminders, weekly-hours chart, calendar view, cycle plan generator, idea
board, GPA calculator, Secondaries, Interviews.

## Run locally

```bash
npm install
cp .env.example .env.local   # set PREMED_SESSION_SECRET and PREMED_SETUP_CODE
npm run dev                  # http://localhost:3000, data in .data/premed.db
```

## Deploy (Vercel + Turso + medschool.jascui.com)

1. **Database.** In Turso: create a database (e.g. `premed`), copy its URL (`libsql://…`) and create a read & write
   token. (CLI: `turso db create premed`, `turso db show premed --url`, `turso db tokens create premed`.)
2. **Vercel project.** Import `JasonCui1504/medschool` (framework: Next.js, no build settings to change).
3. **Environment variables** (Production): `PREMED_DATABASE_URL`, `PREMED_DATABASE_AUTH_TOKEN`,
   `PREMED_SESSION_SECRET` (`openssl rand -hex 32`), `PREMED_SETUP_CODE` (any string you'll type once). Redeploy.
4. **Domain.** Vercel → Settings → Domains → add `medschool.jascui.com`. At your DNS provider add
   `CNAME medschool → cname.vercel-dns.com` (if jascui.com's DNS is on Vercel, it's added automatically).
5. **Account.** Open https://medschool.jascui.com → "Create your account" → enter the setup code, a username and a
   password. Setup closes once the account exists.
6. **iPhone.** Open the site in Safari → Share → Add to Home Screen.

If something's missing, the sign-in page says which variable to fix.
