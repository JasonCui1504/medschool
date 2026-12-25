# Backups

Three layers, from least to most effort for you:

1. **Turso's own point-in-time restore.** Turso keeps a rolling history of each database and can restore it to an
   earlier moment (dashboard → your database → Restore / branch). How far back depends on your Turso plan.
2. **Weekly automatic backup to a private GitHub repo** (below). Every Sunday a GitHub Action copies every table of
   Premed HQ and, if set up, Study into dated JSON files and commits them. If a backup fails, GitHub emails you.
3. **By hand, any time:** Premed HQ → Settings → Data → Export everything; Study → Settings → Backup.

The `medschool` repo is **public**, so backups never go in it: they go in a separate **private** repo.

## Restoring

- **Premed HQ:** make a new, empty Turso database, point `PREMED_DATABASE_URL` / `PREMED_DATABASE_AUTH_TOKEN` at it,
  create your account, then Settings → Data → Import and pick `premed/YYYY-MM-DD.json`.
- **Study:** `study/YYYY-MM-DD.json` is the same format as Study's own Settings → Backup file.

## Setting up the weekly backup

1. Create a **private** GitHub repo, e.g. `premed-backups`.
2. In Turso, create a **read-only** token for each database (Turso dashboard → database → Create token →
   read-only, or `turso db tokens create <db> --read-only`). Read-only means a leaked token can't change anything.
3. In the backup repo: Settings → Secrets and variables → Actions → New repository secret, add
   `PREMED_DATABASE_URL`, `PREMED_DATABASE_AUTH_TOKEN`, and optionally `STUDY_DATABASE_URL`,
   `STUDY_DATABASE_AUTH_TOKEN`.
4. Add to the backup repo: `scripts/backup.mjs` (copy from this repo), `package.json` and
   `.github/workflows/backup.yml` below.
5. Actions tab → Weekly backup → Run workflow, once, to check it works.

`package.json`:

```json
{ "private": true, "type": "module", "dependencies": { "@libsql/client": "^0.18.0" } }
```

`.github/workflows/backup.yml`:

```yaml
name: Weekly backup
on:
  schedule:
    - cron: "17 9 * * 0" # Sundays, 09:17 UTC
  workflow_dispatch:
permissions:
  contents: write
jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm install --no-audit --no-fund
      - run: node scripts/backup.mjs backups
        env:
          PREMED_DATABASE_URL: ${{ secrets.PREMED_DATABASE_URL }}
          PREMED_DATABASE_AUTH_TOKEN: ${{ secrets.PREMED_DATABASE_AUTH_TOKEN }}
          STUDY_DATABASE_URL: ${{ secrets.STUDY_DATABASE_URL }}
          STUDY_DATABASE_AUTH_TOKEN: ${{ secrets.STUDY_DATABASE_AUTH_TOKEN }}
      - name: Commit
        run: |
          git config user.name "backup-bot"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add backups
          git diff --cached --quiet || git commit -m "Backup $(date -u +%F)"
          git push
```
