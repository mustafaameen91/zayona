-- Phase 1: products, suppliers, purchase orders, FIFO stock.

-- The three fixed categories. Accessories are cash-only (no installment plans).
create type product_category as enum ('electrical', 'electronic', 'accessory');

------------------------------------------------------------------ products
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  category product_category not null,
  brand text,
  model text,
  cash_price numeric(14, 0) not null check (cash_price >= 0), -- IQD, the base cash selling price
  image_path text,
  low_stock_threshold integer not null default 0 check (low_stock_threshold >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category on public.products (category) where active;
create index products_name_search on public.products using gin (to_tsvector('simple', name || ' ' || coalesce(brand, '') || ' ' || coalesce(model, '')));

------------------------------------------------------------------ suppliers
create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text,
  address text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

------------------------------------------------------------------ purchase orders
create type po_payment as enum ('cash', 'credit');
create type po_status as enum ('draft', 'received', 'cancelled');

create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  supplier_id uuid not null references public.suppliers on delete restrict,
  order_date date not null default current_date,
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  payment po_payment not null,
  status po_status not null default 'draft',
  notes text,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);
create index purchase_orders_supplier on public.purchase_orders (supplier_id);

create table public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders on delete cascade,
  product_id uuid not null references public.products on delete restrict,
  qty integer not null check (qty > 0),
  unit_cost numeric(14, 2) not null check (unit_cost >= 0), -- in the order's currency
  serials text[] not null default '{}' -- optional IMEI / serial numbers, at most qty of them
    check (cardinality(serials) <= qty)
);
create index purchase_order_items_po on public.purchase_order_items (purchase_order_id);

-- Order totals, in the order's currency and in IQD at the order's rate.
create view public.purchase_order_totals with (security_invoker = true) as
select po.id,
       coalesce(sum(i.qty * i.unit_cost), 0) as total,
       coalesce(sum(i.qty * i.unit_cost), 0) * po.fx_rate as total_iqd,
       coalesce(sum(i.qty), 0) as units
from public.purchase_orders po
left join public.purchase_order_items i on i.purchase_order_id = po.id
group by po.id;

------------------------------------------------------------------ FIFO stock
-- One batch per received order line. Sales consume the oldest batch first.
create table public.stock_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete restrict,
  purchase_order_item_id uuid references public.purchase_order_items on delete restrict,
  received_at timestamptz not null default now(),
  qty_received integer not null check (qty_received > 0),
  qty_remaining integer not null check (qty_remaining between 0 and qty_received),
  unit_cost_iqd numeric(14, 2) not null check (unit_cost_iqd >= 0) -- frozen at the purchase rate
);
create index stock_batches_fifo on public.stock_batches (product_id, received_at) where qty_remaining > 0;

-- Individually tracked units (only when serials were entered).
create table public.stock_units (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete restrict,
  batch_id uuid not null references public.stock_batches on delete restrict,
  serial text not null unique,
  sold boolean not null default false
);
create index stock_units_available on public.stock_units (product_id) where not sold;

create view public.product_stock with (security_invoker = true) as
select p.id as product_id,
       coalesce(sum(b.qty_remaining), 0)::integer as qty,
       coalesce(sum(b.qty_remaining * b.unit_cost_iqd), 0) as value_iqd
from public.products p
left join public.stock_batches b on b.product_id = p.id and b.qty_remaining > 0
group by p.id;

------------------------------------------------------------------ supplier payments & statement
create table public.supplier_payments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers on delete restrict,
  purchase_order_id uuid references public.purchase_orders on delete restrict, -- set for cash orders
  paid_on date not null default current_date,
  amount numeric(14, 2) not null check (amount > 0),
  currency currency not null default 'IQD',
  fx_rate numeric(12, 2) not null default 1 check (fx_rate > 0),
  amount_iqd numeric(16, 2) generated always as (amount * fx_rate) stored,
  notes text,
  created_at timestamptz not null default now(),
  check (currency = 'USD' or fx_rate = 1)
);
create index supplier_payments_supplier on public.supplier_payments (supplier_id);

-- Statement lines: received orders are debits (we owe), payments are credits. All in IQD.
create view public.supplier_ledger with (security_invoker = true) as
select po.supplier_id, po.received_at::date as entry_date, 'purchase'::text as kind,
       po.id as ref_id, po.number as ref_number, t.total as amount, po.currency, po.fx_rate,
       t.total_iqd as debit_iqd, 0::numeric as credit_iqd
from public.purchase_orders po
join public.purchase_order_totals t on t.id = po.id
where po.status = 'received'
union all
select sp.supplier_id, sp.paid_on, 'payment', sp.id, null, sp.amount, sp.currency, sp.fx_rate,
       0, sp.amount_iqd
from public.supplier_payments sp;

create view public.supplier_balances with (security_invoker = true) as
select s.id as supplier_id,
       coalesce(sum(l.debit_iqd), 0) as purchases_iqd,
       coalesce(sum(l.credit_iqd), 0) as paid_iqd,
       coalesce(sum(l.debit_iqd - l.credit_iqd), 0) as balance_iqd
from public.suppliers s
left join public.supplier_ledger l on l.supplier_id = s.id
group by s.id;

------------------------------------------------------------------ receive a purchase order
-- One transaction: lock the order, create FIFO batches and serial units, record the cash payment
-- for cash orders. Receiving twice is refused.
create or replace function public.receive_purchase_order(po_id uuid)
returns void language plpgsql set search_path = public as $$
declare
  po purchase_orders%rowtype;
  item purchase_order_items%rowtype;
  new_batch uuid;
  total numeric;
begin
  select * into po from purchase_orders where id = po_id for update;
  if not found then raise exception 'أمر الشراء غير موجود'; end if;
  if po.status <> 'draft' then raise exception 'أمر الشراء مستلم أو ملغي مسبقاً'; end if;
  if not exists (select 1 from purchase_order_items where purchase_order_id = po_id) then
    raise exception 'أمر الشراء فارغ';
  end if;

  for item in select * from purchase_order_items where purchase_order_id = po_id loop
    insert into stock_batches (product_id, purchase_order_item_id, qty_received, qty_remaining, unit_cost_iqd)
    values (item.product_id, item.id, item.qty, item.qty, item.unit_cost * po.fx_rate)
    returning id into new_batch;

    insert into stock_units (product_id, batch_id, serial)
    select item.product_id, new_batch, trim(s)
    from unnest(item.serials) s where length(trim(s)) > 0;
  end loop;

  update purchase_orders set status = 'received', received_at = now() where id = po_id;

  if po.payment = 'cash' then
    select t.total into total from purchase_order_totals t where t.id = po_id;
    if total > 0 then
      insert into supplier_payments (supplier_id, purchase_order_id, amount, currency, fx_rate, notes)
      values (po.supplier_id, po_id, total, po.currency, po.fx_rate, 'دفع نقدي لأمر الشراء رقم ' || po.number);
    end if;
  end if;
end $$;
revoke execute on function public.receive_purchase_order(uuid) from public, anon;

-- A received order is history: its lines cannot change.
create or replace function public.lock_received_po_items()
returns trigger language plpgsql as $$
declare po_status po_status;
begin
  select status into po_status from purchase_orders
  where id = coalesce(new.purchase_order_id, old.purchase_order_id);
  if po_status <> 'draft' then raise exception 'لا يمكن تعديل أمر شراء مستلم أو ملغي'; end if;
  return coalesce(new, old);
end $$;
create trigger lock_received before insert or update or delete on public.purchase_order_items
  for each row execute function public.lock_received_po_items();

------------------------------------------------------------------ RLS, audit, timestamps
select public.enable_admin_rls(t) from unnest(array[
  'public.products', 'public.suppliers', 'public.purchase_orders', 'public.purchase_order_items',
  'public.stock_batches', 'public.stock_units', 'public.supplier_payments']::regclass[]) t;
select public.enable_audit(t) from unnest(array[
  'public.products', 'public.suppliers', 'public.purchase_orders', 'public.purchase_order_items',
  'public.stock_batches', 'public.stock_units', 'public.supplier_payments']::regclass[]) t;
create trigger touch before update on public.products for each row execute function public.touch_updated_at();
create trigger touch before update on public.suppliers for each row execute function public.touch_updated_at();
create trigger touch before update on public.purchase_orders for each row execute function public.touch_updated_at();

------------------------------------------------------------------ product images
insert into storage.buckets (id, name, public) values ('products', 'products', false)
on conflict (id) do nothing;
create policy products_images on storage.objects for all to authenticated
  using (bucket_id = 'products') with check (bucket_id = 'products');
