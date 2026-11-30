-- Phase 4: salary history, advances, monthly payroll runs (incentives inside the run).

------------------------------------------------------------------ salary history
create table public.employee_salary_history (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees on delete cascade,
  changed_at timestamptz not null default now(),
  previous_salary numeric(14, 2),
  new_salary numeric(14, 2) not null,
  currency currency not null
);

create or replace function public.log_salary_change()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.base_salary is distinct from old.base_salary or new.salary_currency is distinct from old.salary_currency then
    insert into employee_salary_history (employee_id, previous_salary, new_salary, currency)
    values (new.id, case when tg_op = 'UPDATE' then old.base_salary end, new.base_salary, new.salary_currency);
  end if;
  return new;
end $$;
create trigger salary_history after insert or update on public.employees for each row execute function public.log_salary_change();

------------------------------------------------------------------ advances
-- Cash handed to an employee. Leaves the box the day it is given; repaid through payroll deductions.
create table public.advances (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  employee_id uuid not null references public.employees on delete restrict,
  given_on date not null default current_date,
  amount numeric(16, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(18, 2) generated always as (amount * fx_rate) stored,
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);
create index advances_employee on public.advances (employee_id);

------------------------------------------------------------------ payroll
create type payroll_status as enum ('draft', 'approved', 'paid');

create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  period text not null unique check (period ~ '^\d{4}-\d{2}$'), -- YYYY-MM
  status payroll_status not null default 'draft',
  pay_date date,
  notes text,
  approved_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.payroll_items (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.payroll_runs on delete cascade,
  employee_id uuid not null references public.employees on delete restrict,
  employee_name text not null,
  job_title text,
  currency currency not null,
  base_salary numeric(14, 2) not null check (base_salary >= 0),
  bonus numeric(14, 2) not null default 0 check (bonus >= 0),
  incentive_type adjust_type,
  incentive_value numeric(14, 2),
  incentive_amount numeric(14, 2) not null default 0 check (incentive_amount >= 0),
  other_additions numeric(14, 2) not null default 0 check (other_additions >= 0),
  absent_days numeric(4, 1) not null default 0 check (absent_days between 0 and 31),
  absence_deduction numeric(14, 2) generated always as (round(base_salary / 30 * absent_days, 2)) stored,
  penalty numeric(14, 2) not null default 0 check (penalty >= 0),
  other_deductions numeric(14, 2) not null default 0 check (other_deductions >= 0),
  advance_deduction numeric(14, 2) not null default 0 check (advance_deduction >= 0), -- in the salary currency (advances use it too)
  net numeric(14, 2) generated always as (
    base_salary + bonus + incentive_amount + other_additions
    - round(base_salary / 30 * absent_days, 2) - penalty - other_deductions - advance_deduction) stored,
  notes text,
  unique (run_id, employee_id)
);

-- An advance is given in the employee's salary currency, so it is deducted in that same currency.
create or replace function public.advance_in_salary_currency()
returns trigger language plpgsql as $$
begin
  if new.currency <> (select salary_currency from employees where id = new.employee_id) then
    raise exception 'السلفة لازم تكون بنفس عملة راتب الموظف';
  end if;
  return new;
end $$;
create trigger salary_currency before insert on public.advances for each row execute function public.advance_in_salary_currency();

-- Outstanding advance per employee, in the salary currency: given minus what approved or paid runs deducted.
create view public.advance_balances with (security_invoker = true) as
select e.id as employee_id, e.salary_currency as currency,
       coalesce(a.given, 0) as given,
       coalesce(d.deducted, 0) as deducted,
       coalesce(a.given, 0) - coalesce(d.deducted, 0) as outstanding
from public.employees e
left join (select employee_id, sum(amount) given from public.advances group by employee_id) a on a.employee_id = e.id
left join (select i.employee_id, sum(i.advance_deduction) deducted
           from public.payroll_items i join public.payroll_runs r on r.id = i.run_id
           where r.status in ('approved', 'paid') group by i.employee_id) d on d.employee_id = e.id;

-- Lines change only while the run is a draft.
create or replace function public.lock_payroll_items()
returns trigger language plpgsql as $$
declare st payroll_status;
begin
  select status into st from payroll_runs where id = coalesce(new.run_id, old.run_id);
  if st <> 'draft' then raise exception 'المسير معتمد أو مدفوع، ما يتعدل. رجّعه مسودة أول.'; end if;
  return coalesce(new, old);
end $$;
create trigger lock_items before insert or update or delete on public.payroll_items
  for each row execute function public.lock_payroll_items();

-- New run: one line per active employee, salary copied as it is today.
create or replace function public.create_payroll_run(p_period text)
returns uuid language plpgsql set search_path = public as $$
declare rid uuid;
begin
  insert into payroll_runs (period) values (p_period) returning id into rid;
  insert into payroll_items (run_id, employee_id, employee_name, job_title, currency, base_salary)
  select rid, id, name, job_title, salary_currency, base_salary from employees where active order by name;
  return rid;
end $$;
revoke execute on function public.create_payroll_run(text) from public, anon;

create or replace function public.approve_payroll_run(p_run uuid)
returns void language plpgsql set search_path = public as $$
declare bad record;
begin
  perform 1 from payroll_runs where id = p_run and status = 'draft' for update;
  if not found then raise exception 'المسير مو مسودة'; end if;
  -- an advance deduction may not exceed what the employee still owes
  select i.employee_name, i.advance_deduction, b.outstanding into bad
  from payroll_items i join advance_balances b on b.employee_id = i.employee_id
  where i.run_id = p_run and i.advance_deduction > b.outstanding limit 1;
  if found then
    raise exception 'خصم سلفة % (%) أكبر من الباقي عليه (%)', bad.employee_name, bad.advance_deduction, bad.outstanding;
  end if;
  if exists (select 1 from payroll_items where run_id = p_run and net < 0) then
    raise exception 'أكو موظف صافي راتبه بالسالب';
  end if;
  update payroll_runs set status = 'approved', approved_at = now() where id = p_run;
end $$;
revoke execute on function public.approve_payroll_run(uuid) from public, anon;

create or replace function public.reopen_payroll_run(p_run uuid)
returns void language plpgsql set search_path = public as $$
begin
  update payroll_runs set status = 'draft', approved_at = null where id = p_run and status = 'approved';
  if not found then raise exception 'بس المسير المعتمد يرجع مسودة'; end if;
end $$;
revoke execute on function public.reopen_payroll_run(uuid) from public, anon;

------------------------------------------------------------------ paying the run posts salary expenses
alter table public.expenses add column payroll_run_id uuid references public.payroll_runs on delete restrict;

create or replace function public.pay_payroll_run(p_run uuid, p_date date)
returns void language plpgsql set search_path = public as $$
declare
  r payroll_runs%rowtype;
  t record;
  salary_type uuid;
begin
  select * into r from payroll_runs where id = p_run for update;
  if not found or r.status <> 'approved' then raise exception 'المسير لازم يكون معتمد قبل الدفع'; end if;
  select id into salary_type from expense_types where name = 'رواتب';
  if salary_type is null then insert into expense_types (name) values ('رواتب') returning id into salary_type; end if;

  -- one salary expense per currency; the box guard refuses it if the box is short
  for t in select currency, sum(net) as total from payroll_items where run_id = p_run group by currency having sum(net) > 0 loop
    insert into expenses (type_id, spent_on, amount, currency, fx_rate, notes, payroll_run_id)
    values (salary_type, coalesce(p_date, current_date), t.total, t.currency,
            case when t.currency = 'USD' then (select default_usd_rate from settings) else 1 end,
            'رواتب شهر ' || r.period, p_run);
  end loop;
  update payroll_runs set status = 'paid', paid_at = now(), pay_date = coalesce(p_date, current_date) where id = p_run;
end $$;
revoke execute on function public.pay_payroll_run(uuid, date) from public, anon;

------------------------------------------------------------------ advances leave the box
create or replace view public.cash_ledger with (security_invoker = true) as
select o.entry_date, o.box, 'opening'::text as kind, 'opening'::text as source, null::uuid as ref_id,
       null::integer as ref_number, null::uuid as link_id, o.amount as amount_in, 0::numeric as amount_out, o.created_at
from public.opening_balances o
union all
select p.paid_on, p.currency, p.kind::text, 'payment', p.id, p.number, p.sale_id, p.amount, 0, p.created_at
from public.payments p
union all
select sp.paid_on, sp.currency, 'supplier_payment', 'supplier_payment', sp.id, null, sp.supplier_id, 0, sp.amount, sp.created_at
from public.supplier_payments sp
union all
select e.spent_on, e.currency, case when e.payroll_run_id is null then 'expense' else 'salary' end, 'expense', e.id, e.number, e.type_id, 0, e.amount, e.created_at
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
from public.box_transfers t
union all
select a.given_on, a.currency, 'advance', 'advance', a.id, a.number, a.employee_id, 0, a.amount, a.created_at
from public.advances a;

create trigger guard_box after insert on public.advances for each row execute function public.guard_box();
create trigger frozen before update on public.advances for each row execute function public.forbid_update();

------------------------------------------------------------------ RLS, audit
select public.enable_admin_rls(t) from unnest(array[
  'public.employee_salary_history', 'public.advances', 'public.payroll_runs', 'public.payroll_items']::regclass[]) t;
select public.enable_audit(t) from unnest(array[
  'public.advances', 'public.payroll_runs', 'public.payroll_items']::regclass[]) t;
