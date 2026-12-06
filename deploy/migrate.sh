#!/usr/bin/env bash
# Applies supabase/migrations/*.sql that are not yet applied, each in its own transaction, in filename order.
# Records them in supabase_migrations.schema_migrations (same table the Supabase CLI uses, so backups and the CLI agree).
#   DB_CONTAINER=supabase-db deploy/migrate.sh
set -euo pipefail
DB_CONTAINER=${DB_CONTAINER:-supabase-db}
cd "$(dirname "$0")/.."
psql_() { docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@"; }

psql_ -c "create schema if not exists supabase_migrations;
          create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);"

for f in supabase/migrations/*.sql; do
  base=$(basename "$f" .sql); version=${base%%_*}; name=${base#*_}
  applied=$(psql_ -Atc "select 1 from supabase_migrations.schema_migrations where version = '$version'")
  [ -n "$applied" ] && continue
  echo "applying $base"
  { echo "begin;"; cat "$f"; echo; echo "insert into supabase_migrations.schema_migrations (version, name) values ('$version', '$name');"; echo "commit;"; } | psql_
done
echo "migrations up to date"
