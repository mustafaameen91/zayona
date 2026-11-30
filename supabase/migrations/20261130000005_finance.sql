-- Phase 3: cash boxes, partner injections, expenses, box transfers.
--
-- Two boxes, one per currency: every money row lands in the box of its own currency.
-- Box balances are never stored; they are summed from the rows that moved the money (cash_ledger),
-- so a balance can never disagree with its history.

------------------------------------------------------------------ partners
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

-- Cash a partner puts into the company. It counts as income, but the company owes it back.
create table public.partner_injections (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  partner_id uuid not null references public.partners on delete restrict,
  entry_date date not null default current_date,
  amount numeric(16, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(18, 2) generated always as (amount * fx_rate) stored,
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);

-- The company paying an injection back.
create table public.partner_repayments (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  partner_id uuid not null references public.partners on delete restrict,
  entry_date date not null default current_date,
  amount numeric(16, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(18, 2) generated always as (amount * fx_rate) stored,
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);

create view public.partner_balances with (security_invoker = true) as
select p.id as partner_id, p.name,
       coalesce(i.total, 0) as injected_iqd,
       coalesce(r.total, 0) as repaid_iqd,
       coalesce(i.total, 0) - coalesce(r.total, 0) as owed_iqd
from public.partners p
left join (select partner_id, sum(amount_iqd) total from public.partner_injections group by partner_id) i on i.partner_id = p.id
left join (select partner_id, sum(amount_iqd) total from public.partner_repayments group by partner_id) r on r.partner_id = p.id;

------------------------------------------------------------------ expenses
create table public.expense_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  active boolean not null default true
);
insert into public.expense_types (name) values ('إيجار'), ('كهرباء ومولدة'), ('رواتب'), ('نقل'), ('صيانة'), ('ضيافة'), ('أخرى');

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  type_id uuid not null references public.expense_types on delete restrict,
  spent_on date not null default current_date,
  amount numeric(16, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(18, 2) generated always as (amount * fx_rate) stored,
  paid_by text,       -- منو صرف
  received_by text,   -- منو استلم
  notes text,
  receipt_path text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);
create index expenses_date on public.expenses (spent_on);

------------------------------------------------------------------ box transfers (currency exchange)
create table public.box_transfers (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  entry_date date not null default current_date,
  from_currency currency not null,
  to_currency currency not null,
  amount_from numeric(16, 2) not null check (amount_from > 0),
  amount_to numeric(16, 2) not null check (amount_to > 0),
  fx_rate numeric(12, 2) not null check (fx_rate > 0), -- IQD per USD
  notes text,
  created_at timestamptz not null default now(),
  check (from_currency <> to_currency)
);

------------------------------------------------------------------ the ledger
-- Every movement of money, signed: amount_in / amount_out in the box's own currency.
create view public.cash_ledger with (security_invoker = true) as
select p.paid_on as entry_date, p.currency as box, p.kind::text as kind, 'payment'::text as source, p.id as ref_id,
       p.number as ref_number, p.sale_id as link_id, p.amount as amount_in, 0::numeric as amount_out, p.created_at
from public.payments p
union all
select sp.paid_on, sp.currency, 'supplier_payment', 'supplier_payment', sp.id, null, sp.supplier_id, 0, sp.amount, sp.created_at
from public.supplier_payments sp
union all
select e.spent_on, e.currency, 'expense', 'expense', e.id, e.number, e.type_id, 0, e.amount, e.created_at
from public.expenses e
union all
select i.entry_date, i.currency, 'injection', 'partner_injection', i.id, i.number, i.partner_id, i.amount, 0, i.created_at
from public.partner_injections i
union all
select r.entry_date, r.currency, 'partner_repayment', 'partner_repayment', r.id, r.number, r.partner_id, 0, r.amount, r.created_at
from public.partner_repayments r
union all
select t.entry_date, t.from_currency, 'transfer_out', 'box_transfer', t.id, t.number, null, 0, t.amount_from, t.created_at
from public.box_transfers t
union all
select t.entry_date, t.to_currency, 'transfer_in', 'box_transfer', t.id, t.number, null, t.amount_to, 0, t.created_at
from public.box_transfers t;

create view public.box_balances with (security_invoker = true) as
select c.box, coalesce(sum(l.amount_in - l.amount_out), 0) as balance
from (values ('IQD'::currency), ('USD'::currency)) c(box)
left join public.cash_ledger l on l.box = c.box
group by c.box;

------------------------------------------------------------------ RLS, audit, storage
select public.enable_admin_rls(t) from unnest(array[
  'public.partners', 'public.partner_injections', 'public.partner_repayments', 'public.expense_types',
  'public.expenses', 'public.box_transfers']::regclass[]) t;
select public.enable_audit(t) from unnest(array[
  'public.partners', 'public.partner_injections', 'public.partner_repayments', 'public.expense_types',
  'public.expenses', 'public.box_transfers']::regclass[]) t;

-- Money rows are history: corrected by a new entry, never edited in place.
create trigger frozen before update on public.partner_injections for each row execute function public.forbid_update();
create trigger frozen before update on public.partner_repayments for each row execute function public.forbid_update();
create trigger frozen before update on public.box_transfers for each row execute function public.forbid_update();
create trigger frozen before update on public.supplier_payments for each row execute function public.forbid_update();

insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false) on conflict (id) do nothing;
create policy receipts on storage.objects for all to authenticated
  using (bucket_id = 'receipts') with check (bucket_id = 'receipts');
