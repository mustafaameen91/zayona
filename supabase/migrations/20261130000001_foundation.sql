-- Foundation: shared conventions, settings, audit log.
--
-- Conventions every later migration follows:
--   * Two partners, both full admins: every table gets RLS with one policy for `authenticated`.
--     Anonymous users get nothing.
--   * Money columns: amount + currency ('IQD'|'USD') + fx_rate (IQD per 1 USD, 1 for IQD).
--     Reports read amount_iqd, a generated column, so the rate at the time of the transaction is kept forever.
--   * Every business table gets the audit trigger.

create type currency as enum ('IQD', 'USD');

-- Grants full access to signed-in users and none to anon. Called once per table.
create or replace function public.enable_admin_rls(tbl regclass)
returns void language plpgsql as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('create policy admin_all on %s for all to authenticated using (true) with check (true)', tbl);
end $$;

------------------------------------------------------------------ settings
-- Single row (id = true), so the app always reads one settings record.
create table public.settings (
  id boolean primary key default true check (id),
  rounding_unit integer not null default 250 check (rounding_unit in (1, 50, 100, 250, 500, 1000)),
  overdue_alert_days integer not null default 3 check (overdue_alert_days between 0 and 365),
  default_usd_rate numeric(12, 2) not null default 1500 check (default_usd_rate > 0),
  liquidity_alert_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.settings default values;
select public.enable_admin_rls('public.settings');

------------------------------------------------------------------ audit log
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid default auth.uid(),
  table_name text not null,
  row_id text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb
);
create index audit_log_table_row on public.audit_log (table_name, row_id);
create index audit_log_at on public.audit_log (at desc);

alter table public.audit_log enable row level security;
-- Readable by admins, never writable or deletable from the app: only the trigger writes it.
create policy audit_read on public.audit_log for select to authenticated using (true);

create or replace function public.audit_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (table_name, row_id, action, old_data, new_data)
  values (
    tg_table_name,
    coalesce(to_jsonb(new) ->> 'id', to_jsonb(old) ->> 'id'),
    tg_op,
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

create or replace function public.enable_audit(tbl regclass)
returns void language plpgsql as $$
begin
  execute format(
    'create trigger audit after insert or update or delete on %s for each row execute function public.audit_trigger()',
    tbl);
end $$;

select public.enable_audit('public.settings');

-- Keeps updated_at honest on tables that have it.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- Helpers are for migrations only; the app must not call them over the API.
revoke execute on function public.enable_admin_rls(regclass), public.enable_audit(regclass) from public, anon, authenticated;
