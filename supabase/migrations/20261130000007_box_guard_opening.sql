-- 1) Opening balance: the cash already in each box on the day the system starts. One per box.
-- 2) No outflow may take a box below zero (expenses, supplier payments incl. cash purchase orders,
--    partner repayments, currency transfers).

create table public.opening_balances (
  box currency primary key,
  entry_date date not null default current_date,
  amount numeric(16, 2) not null check (amount >= 0),
  notes text,
  created_at timestamptz not null default now()
);
select public.enable_admin_rls('public.opening_balances');
select public.enable_audit('public.opening_balances');
create trigger frozen before update on public.opening_balances for each row execute function public.forbid_update();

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

-- Runs after the row is in: if the box is now negative, the whole statement rolls back.
-- The advisory lock serialises outflows per box, so two payments at once cannot both pass.
create or replace function public.guard_box()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r jsonb := to_jsonb(new); -- one function for several tables with different column names
  b currency := coalesce(r ->> 'from_currency', r ->> 'currency')::currency;
  amt numeric := coalesce(r ->> 'amount_from', r ->> 'amount')::numeric;
  bal numeric;
begin
  perform pg_advisory_xact_lock(hashtext('box:' || b));
  select coalesce(sum(amount_in - amount_out), 0) into bal from cash_ledger where box = b;
  if bal < 0 then
    raise exception 'رصيد صندوق % ما يكفي. المتوفر: %',
      case b when 'IQD' then 'الدينار' else 'الدولار' end,
      to_char(bal + amt, 'FM999,999,999,990.##');
  end if;
  return new;
end $$;

create trigger guard_box after insert on public.expenses for each row execute function public.guard_box();
create trigger guard_box after insert on public.supplier_payments for each row execute function public.guard_box();
create trigger guard_box after insert on public.partner_repayments for each row execute function public.guard_box();
create trigger guard_box after insert on public.box_transfers for each row execute function public.guard_box();
