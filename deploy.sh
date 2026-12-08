#!/usr/bin/env bash
# VPS deploy: pull a pre-built image, sync SQLite additively, restart the container.
# Never runs npm install / npm run build on the server.
set -euo pipefail

cd /home/jan/sports-trackr

COMPOSE=(docker-compose)
if ! command -v docker-compose >/dev/null 2>&1; then
  COMPOSE=(docker compose)
fi

echo "🚀 [1/5] Pulling pre-built image…"
"${COMPOSE[@]}" pull sport

echo "💾 [2/5] Preparing data volume (keeps your SQLite)…"
mkdir -p data backups
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

# One-time cutover from the old bare-metal ./dev.db into ./data/dev.db
if [ ! -f data/dev.db ] && [ -f dev.db ]; then
  echo "→ Moving existing dev.db into data/ (your logs stay)"
  cp -a dev.db "backups/pre-docker-$(date +%Y%m%d-%H%M%S).db"
  cp -a dev.db data/dev.db
  if [ -f dev.db-wal ]; then cp -a dev.db-wal data/dev.db-wal; fi
  if [ -f dev.db-shm ]; then cp -a dev.db-shm data/dev.db-shm; fi
fi

if [ ! -f data/dev.db ]; then
  echo "❌ data/dev.db missing. Aborting so we do not start empty."
  exit 1
fi

# Consistent snapshot before schema sync (safe with a live WAL DB).
if command -v sqlite3 >/dev/null 2>&1; then
  stamp="$(date +%Y%m%d-%H%M%S)"
  sqlite3 data/dev.db ".backup 'backups/pre-deploy-${stamp}.db'"
  echo "→ Backed up to backups/pre-deploy-${stamp}.db"
  find backups -name 'pre-deploy-*.db' -type f -mtime +30 -delete 2>/dev/null || true
fi

echo "🗄️ [3/5] Additive schema sync inside the new image…"
# Stop the app briefly so migrate and app do not race on the same SQLite file.
"${COMPOSE[@]}" stop sport >/dev/null 2>&1 || true
"${COMPOSE[@]}" run --rm --no-deps \
  -e RUN_DB_SYNC=1 \
  -e DATABASE_URL=file:/app/data/dev.db \
  sport

echo "🔄 [4/5] Starting container (and retiring systemd if present)…"
sudo systemctl stop sports-trackr >/dev/null 2>&1 || true
sudo systemctl disable sports-trackr >/dev/null 2>&1 || true
"${COMPOSE[@]}" up -d --remove-orphans sport

echo "🩺 [5/5] Waiting for health…"
ok=0
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "http://127.0.0.1:3005/api/health"; then
    ok=1
    break
  fi
  sleep 1
done

if [ "$ok" != "1" ]; then
  echo "❌ Container did not become healthy on :3005"
  "${COMPOSE[@]}" logs --tail=80 sport || true
  exit 1
fi

echo "✅ Tot llest i operatiu a https://sport.janrosell.com! (Docker, DB preserved)"
