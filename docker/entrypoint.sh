#!/bin/sh
set -eu

DB_URL="${DATABASE_URL:-file:/app/data/dev.db}"
DB_PATH="${DB_URL#file:}"
DB_PATH="${DB_PATH%%\?*}"
mkdir -p "$(dirname "$DB_PATH")"

if [ "${RUN_DB_SYNC:-0}" = "1" ]; then
  echo "→ Syncing SQLite schema (additive only)…"
  node /app/scripts/docker-migrate.mjs
  echo "→ Schema sync done."
  exit 0
fi

exec ./node_modules/.bin/next start --hostname "${HOSTNAME:-0.0.0.0}" --port "${PORT:-3000}"
