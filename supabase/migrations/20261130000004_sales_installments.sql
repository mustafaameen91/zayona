-- Phase 2: employees (reps), installment plans, customers, sales, schedules, payments.
--
-- Decisions:
--   * Installment contracts are in IQD. A payment may be in USD; it is converted at the payment's own rate.
--   * Cash sales may be in IQD or USD.
--   * Payments are never allocated by hand: an installment's paid amount is derived from the sale's total
--     installment payments in due-date order (oldest first), so the schedule can never drift from the money.

create type frequency as enum ('daily', 'weekly', 'monthly');
create type adjust_type as enum ('percent', 'fixed');
create type sale_kind as enum ('cash', 'installment');
create type sale_status as enum ('active', 'completed', 'cancelled');
create type payment_kind as enum ('down_payment', 'installment', 'payoff', 'cash_sale');

------------------------------------------------------------------ employees (phase 4 extends this)
create table public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text,
  job_title text,
  is_rep boolean not null default false,
  base_salary numeric(14, 2) not null default 0 check (base_salary >= 0),
  salary_currency currency not null default 'IQD',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

------------------------------------------------------------------ plans
create table public.installment_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  frequency frequency not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.plan_terms (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.installment_plans on delete cascade,
  months integer not null check (months between 1 and 60),
  active boolean not null default true,
  unique (plan_id, months)
);

-- Default markup per product per plan term. The seller can override it on a single sale.
create table public.product_markups (
  product_id uuid not null references public.products on delete cascade,
  term_id uuid not null references public.plan_terms on delete cascade,
  markup_type adjust_type not null,
  markup_value numeric(14, 2) not null check (markup_value >= 0),
  primary key (product_id, term_id),
  check (markup_type = 'fixed' or markup_value <= 1000)
);

------------------------------------------------------------------ customers
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text,
  phone2 text,
  address text,
  rep_id uuid references public.employees on delete set null,
  disabled boolean not null default false,       -- cannot buy; hidden from reports
  notifications_muted boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_rep on public.customers (rep_id);
create index customers_name on public.customers (name);

create table public.customer_documents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers on delete cascade,
  path text not null,
  label text,
  created_at timestamptz not null default now()
);

------------------------------------------------------------------ sales
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  kind sale_kind not null,
  customer_id uuid references public.customers on delete restrict,
  rep_id uuid references public.employees on delete set null,
  sale_date date not null default current_date,
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  subtotal numeric(16, 2) not null check (subtotal >= 0),          -- after markup, before discount
  discount_type adjust_type,
  discount_value numeric(14, 2),
  discount_amount numeric(16, 2) not null default 0 check (discount_amount >= 0),
  total numeric(16, 2) not null check (total >= 0),
  total_iqd numeric(18, 2) generated always as (total * fx_rate) stored,
  down_payment numeric(16, 2) not null default 0 check (down_payment >= 0),
  -- frozen plan snapshot (installment sales only)
  term_id uuid references public.plan_terms on delete restrict,
  plan_name text,
  frequency frequency,
  months integer,
  installment_count integer,
  cost_iqd numeric(18, 2) not null default 0,                      -- FIFO cost of the goods
  status sale_status not null default 'active',
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1),
  check (kind = 'cash' or (customer_id is not null and currency = 'IQD' and term_id is not null)),
  check (down_payment <= total)
);
create index sales_customer on public.sales (customer_id);
create index sales_rep_date on public.sales (rep_id, sale_date);
create index sales_date on public.sales (sale_date);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales on delete cascade,
  product_id uuid not null references public.products on delete restrict,
  qty integer not null check (qty > 0),
  unit_cash_price numeric(14, 2) not null,
  markup_type adjust_type,
  markup_value numeric(14, 2),
  unit_price numeric(14, 2) not null,     -- after markup
  line_total numeric(16, 2) not null,
  stock_unit_id uuid references public.stock_units on delete restrict,
  cost_iqd numeric(18, 2) not null
);
create index sale_items_sale on public.sale_items (sale_id);

create table public.installments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales on delete cascade,
  seq integer not null check (seq > 0),
  due_date date not null,
  amount numeric(14, 2) not null check (amount > 0),
  unique (sale_id, seq)
);
create index installments_due on public.installments (due_date);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  sale_id uuid not null references public.sales on delete restrict,
  customer_id uuid references public.customers on delete restrict,
  kind payment_kind not null,
  amount numeric(16, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(18, 2) generated always as (amount * fx_rate) stored,
  paid_on date not null default current_date,
  received_by uuid references public.employees on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);
create index payments_sale on public.payments (sale_id);
create index payments_customer on public.payments (customer_id);
create index payments_date on public.payments (paid_on);

------------------------------------------------------------------ derived state
-- Each installment's paid amount: installment payments fill the schedule in due order.
create view public.installment_status with (security_invoker = true) as
with paid as (
  select sale_id, coalesce(sum(amount_iqd), 0) as paid
  from public.payments where kind in ('installment', 'payoff') group by sale_id
), cum as (
  select i.*, coalesce(sum(i.amount) over (partition by i.sale_id order by i.seq
           rows between unbounded preceding and 1 preceding), 0) as before
  from public.installments i
)
select c.id, c.sale_id, c.seq, c.due_date, c.amount,
       least(c.amount, greatest(0, coalesce(p.paid, 0) - c.before)) as paid_amount,
       case
         when least(c.amount, greatest(0, coalesce(p.paid, 0) - c.before)) >= c.amount then 'paid'
         when c.due_date < current_date then 'overdue'
         else 'due'
       end as status,
       greatest(0, current_date - c.due_date) as days_late
from cum c left join paid p on p.sale_id = c.sale_id;

create view public.sale_balances with (security_invoker = true) as
select s.id as sale_id, s.customer_id, s.kind, s.status, s.total, s.down_payment,
       coalesce(pd.down_paid, 0) as down_paid,
       coalesce(pi.installments_paid, 0) as installments_paid,
       s.total - coalesce(pd.down_paid, 0) - coalesce(pi.installments_paid, 0) as remaining,
       coalesce(o.overdue_amount, 0) as overdue_amount,
       coalesce(o.overdue_count, 0) as overdue_count,
       o.oldest_overdue,
       n.next_due_date
from public.sales s
left join (select sale_id, sum(amount_iqd) as down_paid from public.payments where kind = 'down_payment' group by sale_id) pd on pd.sale_id = s.id
left join (select sale_id, sum(amount_iqd) as installments_paid from public.payments where kind in ('installment', 'payoff', 'cash_sale') group by sale_id) pi on pi.sale_id = s.id
left join (select sale_id, sum(amount - paid_amount) as overdue_amount, count(*) as overdue_count, min(due_date) as oldest_overdue
           from public.installment_status where status = 'overdue' group by sale_id) o on o.sale_id = s.id
left join (select sale_id, min(due_date) as next_due_date from public.installment_status where status <> 'paid' group by sale_id) n on n.sale_id = s.id;

------------------------------------------------------------------ FIFO consumption
-- Takes qty units from the oldest batches. Returns the IQD cost. Refuses when stock is short.
create or replace function public.consume_fifo(p_product uuid, p_qty integer)
returns numeric language plpgsql set search_path = public as $$
declare
  b record;
  take integer;
  left_qty integer := p_qty;
  cost numeric := 0;
begin
  for b in select id, qty_remaining, unit_cost_iqd from stock_batches
           where product_id = p_product and qty_remaining > 0
           order by received_at, id for update loop
    exit when left_qty = 0;
    take := least(left_qty, b.qty_remaining);
    update stock_batches set qty_remaining = qty_remaining - take where id = b.id;
    cost := cost + take * b.unit_cost_iqd;
    left_qty := left_qty - take;
  end loop;
  if left_qty > 0 then
    raise exception 'الكمية غير متوفرة بالمخزن: %', (select name from products where id = p_product);
  end if;
  return cost;
end $$;
revoke execute on function public.consume_fifo(uuid, integer) from public, anon, authenticated;

------------------------------------------------------------------ create a sale
-- One transaction. Prices are recomputed here from the product's cash price; the client only chooses.
-- payload: {kind, customer_id, rep_id, sale_date, currency, fx_rate, discount_type, discount_value,
--           down_payment, term_id, notes, items:[{product_id, qty, markup_type, markup_value, stock_unit_id}],
--           schedule:[{seq, due_date, amount}]}
create or replace function public.create_sale(payload jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  k sale_kind := (payload ->> 'kind')::sale_kind;
  cust customers%rowtype;
  v_term_id uuid;
  v_months integer;
  v_plan_name text;
  v_freq frequency;
  it jsonb;
  prod products%rowtype;
  unit_row stock_units%rowtype;
  m_type adjust_type;
  m_value numeric;
  unit_price numeric;
  line_cost numeric;
  v_subtotal numeric := 0;
  disc_type adjust_type := nullif(payload ->> 'discount_type', '')::adjust_type;
  disc_value numeric := coalesce((payload ->> 'discount_value')::numeric, 0);
  disc numeric := 0;
  v_total numeric;
  v_down numeric := coalesce((payload ->> 'down_payment')::numeric, 0);
  cur currency := coalesce(payload ->> 'currency', 'IQD')::currency;
  rate numeric := case when coalesce(payload ->> 'currency', 'IQD') = 'USD' then (payload ->> 'fx_rate')::numeric else 1 end;
  sched_sum numeric;
  sched_count integer;
  new_id uuid := gen_random_uuid();
  sale_day date := coalesce(nullif(payload ->> 'sale_date', '')::date, current_date);
  cost_total numeric := 0;
begin
  if auth.uid() is null then raise exception 'غير مسموح'; end if;
  if jsonb_array_length(coalesce(payload -> 'items', '[]')) = 0 then raise exception 'ماكو أصناف بالبيعة'; end if;

  if payload ->> 'customer_id' is not null then
    select * into cust from customers where id = (payload ->> 'customer_id')::uuid;
    if not found then raise exception 'العميل غير موجود'; end if;
    if cust.disabled then raise exception 'العميل موقوف، ما ينباع له'; end if;
  end if;

  if k = 'installment' then
    if cust.id is null then raise exception 'البيع بالأقساط يحتاج عميل'; end if;
    if cur <> 'IQD' then raise exception 'عقود الأقساط بالدينار'; end if;
    if jsonb_array_length(payload -> 'items') <> 1 or ((payload -> 'items' -> 0 ->> 'qty')::int) <> 1 then
      raise exception 'بيعة الأقساط لجهاز واحد';
    end if;
    select t.id, t.months, p.name, p.frequency into v_term_id, v_months, v_plan_name, v_freq
    from plan_terms t join installment_plans p on p.id = t.plan_id
    where t.id = (payload ->> 'term_id')::uuid and t.active and p.active;
    if not found then raise exception 'الخطة غير موجودة أو موقوفة'; end if;
  end if;

  -- the sale row first (items reference it); totals are filled in after pricing
  insert into sales (id, kind, customer_id, rep_id, sale_date, currency, fx_rate, subtotal, total, notes,
                     term_id, plan_name, frequency, months)
  values (new_id, k, cust.id, coalesce(nullif(payload ->> 'rep_id', '')::uuid, cust.rep_id), sale_day, cur, rate, 0, 0,
          nullif(payload ->> 'notes', ''), v_term_id, v_plan_name, v_freq, v_months);

  for it in select * from jsonb_array_elements(payload -> 'items') loop
    select * into prod from products where id = (it ->> 'product_id')::uuid and active;
    if not found then raise exception 'منتج غير موجود أو موقوف'; end if;
    if k = 'installment' and prod.category = 'accessory' then raise exception 'الإكسسوارات بيع نقدي فقط'; end if;

    m_type := nullif(it ->> 'markup_type', '')::adjust_type;
    m_value := coalesce((it ->> 'markup_value')::numeric, 0);
    if k = 'cash' then m_type := null; m_value := 0; end if;
    if m_value < 0 then raise exception 'التحميل لا يكون بالسالب'; end if;

    -- cash price is IQD; a USD cash sale converts it at the sale rate
    unit_price := prod.cash_price / rate
                  + case m_type when 'percent' then round(prod.cash_price * m_value / 100) when 'fixed' then m_value else 0 end;
    if cur = 'USD' then unit_price := round(unit_price, 2); end if;

    line_cost := consume_fifo(prod.id, (it ->> 'qty')::int);
    cost_total := cost_total + line_cost;

    if nullif(it ->> 'stock_unit_id', '') is not null then
      update stock_units set sold = true
      where id = (it ->> 'stock_unit_id')::uuid and product_id = prod.id and not sold
      returning * into unit_row;
      if not found then raise exception 'الرقم التسلسلي غير متوفر'; end if;
    end if;

    insert into sale_items (sale_id, product_id, qty, unit_cash_price, markup_type, markup_value, unit_price, line_total, stock_unit_id, cost_iqd)
    values (new_id, prod.id, (it ->> 'qty')::int, prod.cash_price, m_type, m_value, unit_price,
            unit_price * (it ->> 'qty')::int, nullif(it ->> 'stock_unit_id', '')::uuid, line_cost);
    v_subtotal := v_subtotal + unit_price * (it ->> 'qty')::int;
  end loop;

  disc := case disc_type when 'percent' then round(v_subtotal * disc_value / 100, case when cur = 'USD' then 2 else 0 end)
                         when 'fixed' then disc_value else 0 end;
  if disc < 0 or disc > v_subtotal then raise exception 'الخصم أكبر من السعر'; end if;
  v_total := v_subtotal - disc;
  if v_down < 0 or v_down > v_total then raise exception 'المقدمة أكبر من المبلغ الكلي'; end if;

  if k = 'installment' then
    select coalesce(sum((s ->> 'amount')::numeric), 0), count(*) into sched_sum, sched_count
    from jsonb_array_elements(coalesce(payload -> 'schedule', '[]')) s;
    if v_total - v_down > 0 and (sched_count = 0 or sched_sum <> v_total - v_down) then
      raise exception 'جدول الأقساط لا يساوي المتبقي (% مقابل %)', sched_sum, v_total - v_down;
    end if;
    insert into installments (sale_id, seq, due_date, amount)
    select new_id, (s ->> 'seq')::int, (s ->> 'due_date')::date, (s ->> 'amount')::numeric
    from jsonb_array_elements(payload -> 'schedule') s;
    if exists (select 1 from installments where sale_id = new_id and due_date <= sale_day) then
      raise exception 'تاريخ قسط قبل تاريخ البيع';
    end if;
  else
    v_down := 0;
  end if;

  update sales set subtotal = v_subtotal, discount_type = disc_type,
                   discount_value = case when disc_type is null then null else disc_value end,
                   discount_amount = disc, total = v_total, down_payment = v_down,
                   installment_count = case when k = 'installment' then sched_count end,
                   cost_iqd = cost_total,
                   status = (case when k = 'cash' or v_total - v_down = 0 then 'completed' else 'active' end)::sale_status
  where id = new_id;

  -- money in: the full cash sale, or the down payment
  if k = 'cash' and v_total > 0 then
    insert into payments (sale_id, customer_id, kind, amount, currency, fx_rate, paid_on)
    values (new_id, cust.id, 'cash_sale', v_total, cur, rate, sale_day);
  elsif k = 'installment' and v_down > 0 then
    insert into payments (sale_id, customer_id, kind, amount, currency, fx_rate, paid_on)
    values (new_id, cust.id, 'down_payment', v_down, 'IQD', 1, sale_day);
  end if;

  return new_id;
end $$;
revoke execute on function public.create_sale(jsonb) from public, anon;

------------------------------------------------------------------ record a payment
-- Installment or payoff payments against an installment sale. A payoff must clear the balance exactly;
-- nothing may be paid beyond what is owed.
create or replace function public.record_payment(
  p_sale uuid, p_kind payment_kind, p_amount numeric, p_currency currency, p_fx_rate numeric,
  p_paid_on date, p_received_by uuid, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  s sales%rowtype;
  owed numeric;
  applied numeric;
  rate numeric := case when p_currency = 'USD' then p_fx_rate else 1 end;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'غير مسموح'; end if;
  if p_kind not in ('installment', 'payoff') then raise exception 'نوع الدفعة غير صحيح'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'المبلغ لازم يكون أكبر من صفر'; end if;
  if p_currency = 'USD' and (rate is null or rate <= 0) then raise exception 'سعر الصرف مطلوب'; end if;

  select * into s from sales where id = p_sale for update;
  if not found or s.kind <> 'installment' then raise exception 'البيعة غير موجودة'; end if;
  if s.status = 'cancelled' then raise exception 'البيعة ملغاة'; end if;

  select remaining into owed from sale_balances where sale_id = p_sale;
  applied := round(p_amount * rate);
  if owed <= 0 then raise exception 'البيعة مسددة بالكامل'; end if;
  if applied > owed then raise exception 'المبلغ أكبر من المتبقي (%)', owed; end if;
  if p_kind = 'payoff' and applied <> owed then raise exception 'التسديد الكامل لازم يساوي المتبقي (%)', owed; end if;

  insert into payments (sale_id, customer_id, kind, amount, currency, fx_rate, paid_on, received_by, notes)
  values (p_sale, s.customer_id, p_kind, p_amount, p_currency, rate, coalesce(p_paid_on, current_date), p_received_by, nullif(p_notes, ''))
  returning id into new_id;

  if applied = owed then update sales set status = 'completed' where id = p_sale; end if;
  return new_id;
end $$;
revoke execute on function public.record_payment(uuid, payment_kind, numeric, currency, numeric, date, uuid, text) from public, anon;

-- Money records are history: a payment or sale line is never edited in place.
create or replace function public.forbid_update()
returns trigger language plpgsql as $$
begin
  raise exception 'هذا السجل ما يتعدل';
end $$;
create trigger frozen before update on public.payments for each row execute function public.forbid_update();
create trigger frozen before update on public.sale_items for each row execute function public.forbid_update();
create trigger frozen before update on public.installments for each row execute function public.forbid_update();

------------------------------------------------------------------ RLS, audit, timestamps, storage
select public.enable_admin_rls(t) from unnest(array[
  'public.employees', 'public.installment_plans', 'public.plan_terms', 'public.product_markups', 'public.customers',
  'public.customer_documents', 'public.sales', 'public.sale_items', 'public.installments', 'public.payments']::regclass[]) t;
select public.enable_audit(t) from unnest(array[
  'public.employees', 'public.installment_plans', 'public.plan_terms', 'public.product_markups', 'public.customers',
  'public.customer_documents', 'public.sales', 'public.sale_items', 'public.installments', 'public.payments']::regclass[]) t;
create trigger touch before update on public.employees for each row execute function public.touch_updated_at();
create trigger touch before update on public.customers for each row execute function public.touch_updated_at();

insert into storage.buckets (id, name, public) values ('customer-docs', 'customer-docs', false) on conflict (id) do nothing;
create policy customer_docs on storage.objects for all to authenticated
  using (bucket_id = 'customer-docs') with check (bucket_id = 'customer-docs');

-- Sales, items, schedules and payments are written only through create_sale / record_payment.
revoke insert, update, delete on public.sales, public.sale_items, public.installments, public.payments from authenticated;
