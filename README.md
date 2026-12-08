# Sports Trackr

Keep track of all your daily sport sessions.
Find it at [sport.janrosell.com](https://sport.janrosell.com)

> nextjs + sqlite · Docker on the VPS

## Deploy

Build and push the image from your laptop (the server never compiles):

```bash
./scripts/release-docker.sh
```

On the VPS (`ion`):

```bash
cd ~/sports-trackr && ./deploy.sh
```

SQLite lives in `~/sports-trackr/data/dev.db` (bind-mounted). Deploy backs it up before any additive schema sync.

## Configuration

Copy `.env.example` to `.env`. Key variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite file URL. Local: `file:./dev.db`. Docker overrides it to `file:/app/data/dev.db` (host file: `./data/dev.db`). |
| `AUTH_SECRET` | Session signing secret, 16+ characters. Required in production. |
| `REGISTRATION_CODE` | Invite code needed to register. Required in production. |
| `ADMIN_USERNAMES` | Comma-separated usernames that get the admin panel in Settings (in addition to users with the `ADMIN` role). Defaults to `jan` when unset. Example: `ADMIN_USERNAMES="jan,alex"`. |
| `BACKUP_REMOTE` | Optional rsync target for `scripts/backup-db.sh`, e.g. `user@host:/srv/backups/trackr/`. When set, each verified backup is also copied there. |
| `RESEND_API_KEY`, `CONTACT_EMAIL`, `RESEND_FROM` | Optional contact form email. |

## Docker deploy

1. On your laptop, `./scripts/release-docker.sh` runs `npm test` first (the release stops if tests fail), then builds and pushes the image. There are no GitHub Actions; releases are manual.
2. On the VPS, `./deploy.sh` pulls the image, takes a consistent SQLite backup into `backups/`, stops the app, runs the additive schema sync (`docker-migrate`), then starts the container.
3. Deploy waits for `GET /api/health` (it runs `SELECT 1` against the database) before reporting success. The same endpoint is the container healthcheck in `docker-compose.yml`.

## Database migrations

The production path is `scripts/docker-migrate.mjs`, run by `deploy.sh` inside the new image. It runs the small additive `scripts/add-*.mjs` column and table scripts, then `prisma db push` (never `--force-reset` or `--accept-data-loss`), then `scripts/purge-sessions.mjs` to delete expired sessions.

`prisma/migrations` is historical. Do not use `prisma migrate deploy` for production; change `prisma/schema.prisma`, and add an additive script to `scripts/` first if `db push` alone cannot apply the change safely.

## Backups

`scripts/backup-db.sh` writes a consistent copy with `sqlite3 .backup`, runs `PRAGMA integrity_check` on it (a failed check renames the file to `*.corrupt` and exits non-zero), prunes backups older than 30 days, and rsyncs the new file to `BACKUP_REMOTE` if that is set.

Install a daily job (03:15 by default, override with `CRON_SCHEDULE`):

```bash
./scripts/install-backup-cron.sh
```

## Rate limiting

Login and registration failures are rate limited per IP and username. The counters live in the memory of the single Node process, so they reset on restart and are not shared between instances. That is fine for the single-container deploy here; add a shared store before running more than one replica. Behind nginx, make sure `X-Forwarded-For` is set so the client IP is correct.

## Development

```bash
npm install
npm run dev
npm test
```
