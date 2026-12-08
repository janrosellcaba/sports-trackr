#!/usr/bin/env bash
# Install (or update) a daily cron job that runs scripts/backup-db.sh.
# Safe to re-run: it replaces its own entry and leaves other cron lines alone.
#
#   ./scripts/install-backup-cron.sh            # daily at 03:15
#   CRON_SCHEDULE="30 4 * * *" ./scripts/install-backup-cron.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCRIPT="$ROOT/scripts/backup-db.sh"
SCHEDULE="${CRON_SCHEDULE:-15 3 * * *}"
LOG="${BACKUP_LOG:-$ROOT/backups/backup-cron.log}"
MARK="# trackr-backup-db"

if ! command -v crontab >/dev/null 2>&1; then
  echo "❌ crontab not found. Install cron first." >&2
  exit 1
fi
if [ ! -f "$SCRIPT" ]; then
  echo "❌ $SCRIPT not found." >&2
  exit 1
fi
chmod +x "$SCRIPT"
mkdir -p "$(dirname "$LOG")"

entry="$SCHEDULE $SCRIPT >> $LOG 2>&1 $MARK"
current="$(crontab -l 2>/dev/null || true)"
{
  printf '%s\n' "$current" | grep -vF "$MARK" || true
  printf '%s\n' "$entry"
} | crontab -

echo "✅ Installed: $entry"
