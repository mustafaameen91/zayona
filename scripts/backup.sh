#!/usr/bin/env bash
# Daily backup of بورصة زيونة: the whole Postgres database (data + auth users) and the uploaded files.
#   crontab:  30 2 * * *  /opt/zayona/scripts/backup.sh >> /var/log/zayona-backup.log 2>&1
# Settings (env), defaults match the self-hosted Supabase docker-compose names:
#   DB_CONTAINER=supabase-db  STORAGE_CONTAINER=supabase-storage  STORAGE_PATH=/var/lib/storage
#   BACKUP_DIR=/var/backups/zayona  KEEP_DAYS=30
#   BACKUP_REMOTE=<rclone remote:path>  optional off-server copy (use an rclone "crypt" remote: the dump holds password hashes)
set -euo pipefail
umask 077 # dumps contain customer data and password hashes: owner-only

DOCKER=${DOCKER:-docker}
DB_CONTAINER=${DB_CONTAINER:-supabase-db}
STORAGE_CONTAINER=${STORAGE_CONTAINER:-supabase-storage}
STORAGE_PATH=${STORAGE_PATH:-/var/lib/storage}
BACKUP_DIR=${BACKUP_DIR:-/var/backups/zayona}
KEEP_DAYS=${KEEP_DAYS:-30}

stamp=$(TZ=Asia/Baghdad date +%Y-%m-%d_%H%M)
dir="$BACKUP_DIR/$stamp"
mkdir -p "$dir"
fail() { echo "$(date '+%Y-%m-%dT%H:%M:%S%z') BACKUP FAILED: $*" >&2; rm -rf "$dir"; exit 1; }

# 1) database, in two parts so a restore never fights Supabase's own internals:
#    app.dump   = our schema + data (public) and the migration history
#    users.dump = data only of the accounts and file records; Supabase services own those tables' structure
$DOCKER exec "$DB_CONTAINER" pg_dump -U postgres -Fc --schema=public --schema=supabase_migrations postgres > "$dir/app.dump" || fail "pg_dump app"
$DOCKER exec "$DB_CONTAINER" pg_dump -U postgres -Fc --data-only \
  -t auth.users -t auth.identities -t storage.buckets -t storage.objects postgres > "$dir/users.dump" || fail "pg_dump users"
for f in app.dump users.dump; do
  [ -s "$dir/$f" ] || fail "empty $f"
  $DOCKER exec -i "$DB_CONTAINER" pg_restore --list < "$dir/$f" > /dev/null || fail "$f unreadable"
done

# 2) uploaded files (ID documents, receipts, product photos)
$DOCKER exec "$STORAGE_CONTAINER" tar -C "$STORAGE_PATH" -czf - . > "$dir/storage.tgz" || fail "storage tar"
tar -tzf "$dir/storage.tgz" > /dev/null || fail "storage archive unreadable"

# 3) checksums, so a copy can be verified before restoring
( cd "$dir" && if command -v sha256sum >/dev/null; then sha256sum app.dump users.dump storage.tgz; else shasum -a 256 app.dump users.dump storage.tgz; fi ) > "$dir/SHA256SUMS"

# 4) off-server copy: a backup on the same disk does not survive a dead disk
if [ -n "${BACKUP_REMOTE:-}" ]; then
  command -v rclone >/dev/null || fail "BACKUP_REMOTE set but rclone is not installed"
  rclone copy "$dir" "$BACKUP_REMOTE/$stamp" || fail "remote copy"
fi

# 5) retention
find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime +"$KEEP_DAYS" -exec rm -rf {} +

echo "$(date '+%Y-%m-%dT%H:%M:%S%z') backup ok: $dir ($(du -sh "$dir" | cut -f1))"
