#!/usr/bin/env bash
# Restore or verify a backup made by backup.sh. Target: a running Supabase of the same version.
#   scripts/restore.sh --verify  <backup-dir>   checks checksums and restores into a throw-away database; touches nothing live
#   scripts/restore.sh --restore <backup-dir>   REPLACES the live data and files (stop the app first; asks to confirm)
# Uses the same env settings as backup.sh.
set -euo pipefail
DOCKER=${DOCKER:-docker}
DB_CONTAINER=${DB_CONTAINER:-supabase-db}
STORAGE_CONTAINER=${STORAGE_CONTAINER:-supabase-storage}
STORAGE_PATH=${STORAGE_PATH:-/var/lib/storage}

mode=${1:-}; dir=${2:-}
[ -n "$dir" ] && [ -f "$dir/app.dump" ] && [ -f "$dir/users.dump" ] && [ -f "$dir/storage.tgz" ] || { echo "usage: $0 --verify|--restore <backup-dir>"; exit 2; }
( cd "$dir" && if command -v sha256sum >/dev/null; then sha256sum -c SHA256SUMS; else shasum -a 256 -c SHA256SUMS; fi ) || { echo "checksum mismatch: backup is damaged"; exit 1; }

# supabase_admin (superuser inside the db container): default privileges and storage policies need it
DB_SUPERUSER=${DB_SUPERUSER:-supabase_admin}
psql_() { $DOCKER exec -i "$DB_CONTAINER" psql -U "$DB_SUPERUSER" -d postgres -v ON_ERROR_STOP=1 "$@"; }
restore_() { $DOCKER exec -i "$DB_CONTAINER" pg_restore -U "$DB_SUPERUSER" --exit-on-error "$@"; }
counts="select 'customers', count(*) from public.customers union all select 'sales', count(*) from public.sales
  union all select 'payments', count(*) from public.payments union all select 'expenses', count(*) from public.expenses"

case "$mode" in
  --verify)
    psql_ -qc "drop database if exists restore_check" -c "create database restore_check"
    # a bare database: give it the few auth pieces our schema points at, so the app part restores on its own
    $DOCKER exec -i "$DB_CONTAINER" psql -U "$DB_SUPERUSER" -d restore_check -v ON_ERROR_STOP=1 -q <<'SQL'
drop schema public cascade;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql as 'select null::uuid';
SQL
    # the admin list's link to real accounts is checked on a real restore, not here
    restore_ --list < "$dir/app.dump" | grep -v 'FK CONSTRAINT public app_admins' | $DOCKER exec -i "$DB_CONTAINER" sh -c 'cat > /tmp/restore_check.list'
    $DOCKER exec -i "$DB_CONTAINER" pg_restore -U "$DB_SUPERUSER" --exit-on-error -d restore_check --no-owner --no-acl -L /tmp/restore_check.list < "$dir/app.dump"
    echo "rows in the backup:"; $DOCKER exec -i "$DB_CONTAINER" psql -U "$DB_SUPERUSER" -d restore_check -Atc "$counts"
    psql_ -qc "drop database restore_check"
    echo "accounts/file records: $(restore_ --list < "$dir/users.dump" | grep -c 'TABLE DATA') tables"
    echo "files: $(tar -tzf "$dir/storage.tgz" | grep -vc '/$')"
    ;;
  --restore)
    read -r -p "This REPLACES the live data and uploaded files with $dir. Type RESTORE to continue: " ok
    [ "$ok" = "RESTORE" ] || { echo "cancelled"; exit 1; }
    # one transaction for the wipe: nothing half-deleted if it fails
    psql_ -q <<'SQL'
set client_min_messages = warning; -- the cascade list is noise
begin;
drop schema if exists public cascade;
drop schema if exists supabase_migrations cascade;
truncate auth.users, auth.identities cascade;
-- Supabase blocks direct deletes from storage tables unless this is set; the files themselves come back from storage.tgz
set local storage.allow_delete_query = 'true';
delete from storage.objects;
delete from storage.buckets;
commit;
SQL
    restore_ -d postgres --data-only < "$dir/users.dump"   # accounts first: app_admins points at them
    restore_ -d postgres < "$dir/app.dump"
    # database-level setting from migration 3; not part of the dump and the restored history skips that migration
    psql_ -qc "alter database postgres set timezone to 'Asia/Baghdad'"
    # storage policies live on storage.objects (not in app.dump) and were dropped with is_admin(); keep in sync with migration 13
    psql_ -q <<'SQL'
create policy products_images on storage.objects for all to authenticated
  using (bucket_id = 'products' and public.is_admin()) with check (bucket_id = 'products' and public.is_admin());
create policy customer_docs on storage.objects for all to authenticated
  using (bucket_id = 'customer-docs' and public.is_admin()) with check (bucket_id = 'customer-docs' and public.is_admin());
create policy receipts on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and public.is_admin()) with check (bucket_id = 'receipts' and public.is_admin());
SQL
    $DOCKER exec -i "$STORAGE_CONTAINER" sh -c "tar -C '$STORAGE_PATH' -xzf -" < "$dir/storage.tgz"
    echo "restored. rows now:"; psql_ -Atc "$counts"
    ;;
  *) echo "usage: $0 --verify|--restore <backup-dir>"; exit 2 ;;
esac
