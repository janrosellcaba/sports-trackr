#!/usr/bin/env bash
set -euo pipefail
cd /home/jan/sports-trackr
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi
mkdir -p /home/jan/sports-trackr/backups
# Prefer the Docker data volume; fall back to legacy bare-metal path.
if [ -f data/dev.db ]; then
  db="data/dev.db"
else
  url="${DATABASE_URL:-file:./dev.db}"
  db="${url#file:}"
  db="${db%%\?*}"
  # Container path is meaningless on the host.
  if [[ "$db" == /app/data/* ]]; then
    db="data/${db##*/}"
  fi
fi
dest="/home/jan/sports-trackr/backups/trackr-$(date +%Y%m%d-%H%M%S).db"
sqlite3 "$db" ".backup '$dest'"
echo "Backed up $db to $dest"

# A backup you cannot open is not a backup. Keep the bad file for inspection.
check="$(sqlite3 "$dest" "PRAGMA integrity_check;")"
if [ "$check" != "ok" ]; then
  echo "❌ Integrity check failed for $dest:" >&2
  echo "$check" >&2
  mv "$dest" "$dest.corrupt"
  exit 1
fi
echo "Integrity check: ok"

find /home/jan/sports-trackr/backups -name 'trackr-*.db' -type f -mtime +30 -delete

# Optional off-box copy, e.g. BACKUP_REMOTE="user@host:/srv/backups/trackr/"
if [ -n "${BACKUP_REMOTE:-}" ]; then
  if ! command -v rsync >/dev/null 2>&1; then
    echo "❌ BACKUP_REMOTE is set but rsync is not installed." >&2
    exit 1
  fi
  rsync -az "$dest" "$BACKUP_REMOTE"
  echo "Copied $dest to $BACKUP_REMOTE"
fi

