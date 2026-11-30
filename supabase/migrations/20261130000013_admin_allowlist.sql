-- Security: only listed partner accounts are admins.
-- Before this, every policy said "any signed-in user" — so one stray sign-up (e.g. GOTRUE_DISABLE_SIGNUP left
-- unset on the server) would have been a full admin, and create_sale / record_payment (SECURITY DEFINER)
-- would have let any signed-in account write sales and payments.

create table public.app_admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security; -- no policies: managed by scripts/create-user.mjs only

-- No automatic seeding: partners are added only by scripts/create-user.mjs, so a stray account that
-- already exists on the server never becomes an admin.

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_admins where user_id = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Swap every "authenticated = true" policy for an admin check.
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname, cmd from pg_policies
           where schemaname = 'public' and roles = '{authenticated}' and qual = 'true' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
    if r.cmd = 'SELECT' then
      execute format('create policy %I on %I.%I for select to authenticated using (public.is_admin())', r.policyname, r.schemaname, r.tablename);
    else
      execute format('create policy %I on %I.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', r.policyname, r.schemaname, r.tablename);
    end if;
  end loop;
end $$;

create or replace function public.enable_admin_rls(tbl regclass)
returns void language plpgsql as $$
begin
  execute format('alter table %s enable row level security', tbl);
  execute format('create policy admin_all on %s for all to authenticated using (public.is_admin()) with check (public.is_admin())', tbl);
end $$;
revoke execute on function public.enable_admin_rls(regclass) from public, anon, authenticated;

-- Private buckets: admins only. (scripts/restore.sh re-creates these three after a restore: keep them in sync.)
drop policy products_images on storage.objects;
drop policy customer_docs on storage.objects;
drop policy receipts on storage.objects;
create policy products_images on storage.objects for all to authenticated
  using (bucket_id = 'products' and public.is_admin()) with check (bucket_id = 'products' and public.is_admin());
create policy customer_docs on storage.objects for all to authenticated
  using (bucket_id = 'customer-docs' and public.is_admin()) with check (bucket_id = 'customer-docs' and public.is_admin());
create policy receipts on storage.objects for all to authenticated
  using (bucket_id = 'receipts' and public.is_admin()) with check (bucket_id = 'receipts' and public.is_admin());

-- The two SECURITY DEFINER entry points now require an admin, not just a session.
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
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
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
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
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
