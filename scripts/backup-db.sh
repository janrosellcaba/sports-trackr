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
find /home/jan/sports-trackr/backups -name 'trackr-*.db' -type f -mtime +30 -delete

