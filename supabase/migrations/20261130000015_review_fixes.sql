-- Code review follow-ups.

------------------------------------------------------------------ payments: IQD value in whole dinars
-- Installments are whole dinars, so a USD payment's IQD value must be too; otherwise a "completed" sale keeps 0.40 owed.
alter table public.payments alter column amount_iqd set expression as (round(amount * fx_rate));

------------------------------------------------------------------ balances in the sale's own currency
-- A USD cash sale was showing IQD payments subtracted from a USD total.
create or replace view public.sale_balances with (security_invoker = true) as
select s.id as sale_id, s.customer_id, s.kind, s.status, s.total, s.down_payment,
       coalesce(pd.down_paid, 0) / s.fx_rate as down_paid,
       coalesce(pi.installments_paid, 0) / s.fx_rate as installments_paid,
       s.total - (coalesce(pd.down_paid, 0) + coalesce(pi.installments_paid, 0)) / s.fx_rate as remaining,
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

------------------------------------------------------------------ IMEI-tracked stock stays in step with batch counts
-- FIFO only takes pieces that carry no IMEI: a batch's free capacity is its remaining count minus its unsold IMEIs.
create or replace function public.consume_fifo(p_product uuid, p_qty integer)
returns numeric language plpgsql set search_path = public as $$
declare
  b record;
  take integer;
  left_qty integer := p_qty;
  cost numeric := 0;
begin
  for b in select sb.id, sb.unit_cost_iqd,
                  sb.qty_remaining - (select count(*) from stock_units u where u.batch_id = sb.id and not u.sold) as free
           from stock_batches sb
           where sb.product_id = p_product and sb.qty_remaining > 0
           order by sb.received_at, sb.id for update of sb loop
    exit when left_qty = 0;
    continue when b.free <= 0;
    take := least(left_qty, b.free);
    update stock_batches set qty_remaining = qty_remaining - take where id = b.id;
    cost := cost + take * b.unit_cost_iqd;
    left_qty := left_qty - take;
  end loop;
  if left_qty > 0 then
    if exists (select 1 from stock_units where product_id = p_product and not sold) then
      raise exception 'القطع المتبقية من % مسجلة بـ IMEI: اختر الـ IMEI لكل قطعة', (select name from products where id = p_product);
    end if;
    raise exception 'الكمية غير متوفرة بالمخزن: %', (select name from products where id = p_product);
  end if;
  return cost;
end $$;
revoke execute on function public.consume_fifo(uuid, integer) from public, anon, authenticated;

-- One IMEI-tracked piece: marked sold and taken from its own batch.
create or replace function public.consume_unit(p_unit uuid, p_product uuid)
returns numeric language plpgsql set search_path = public as $$
declare u stock_units%rowtype; cost numeric;
begin
  update stock_units set sold = true where id = p_unit and product_id = p_product and not sold returning * into u;
  if not found then raise exception 'الرقم التسلسلي غير متوفر'; end if;
  update stock_batches set qty_remaining = qty_remaining - 1 where id = u.batch_id and qty_remaining > 0
  returning unit_cost_iqd into cost;
  if not found then raise exception 'دفعة هذا الـ IMEI نافدة'; end if;
  return cost;
end $$;
revoke execute on function public.consume_unit(uuid, uuid) from public, anon, authenticated;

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
                  + case m_type when 'percent' then round(prod.cash_price * m_value / 100) when 'fixed' then case when cur = 'IQD' then round(m_value) else m_value end else 0 end;
    if cur = 'USD' then unit_price := round(unit_price, 2); end if;

    -- a chosen IMEI comes out of its own batch; anything else only from pieces that carry no IMEI
    if nullif(it ->> 'stock_unit_id', '') is not null then
      if (it ->> 'qty')::int <> 1 then raise exception 'كل IMEI لقطعة وحدة: خلي الكمية 1'; end if;
      line_cost := consume_unit((it ->> 'stock_unit_id')::uuid, prod.id);
    else
      line_cost := consume_fifo(prod.id, (it ->> 'qty')::int);
    end if;
    cost_total := cost_total + line_cost;

    insert into sale_items (sale_id, product_id, qty, unit_cash_price, markup_type, markup_value, unit_price, line_total, stock_unit_id, cost_iqd)
    values (new_id, prod.id, (it ->> 'qty')::int, prod.cash_price, m_type, m_value, unit_price,
            unit_price * (it ->> 'qty')::int, nullif(it ->> 'stock_unit_id', '')::uuid, line_cost);
    v_subtotal := v_subtotal + unit_price * (it ->> 'qty')::int;
  end loop;

  disc := case disc_type when 'percent' then round(v_subtotal * disc_value / 100, case when cur = 'USD' then 2 else 0 end)
                         when 'fixed' then round(disc_value, case when cur = 'USD' then 2 else 0 end) else 0 end;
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
  if p_currency = 'IQD' and p_amount <> trunc(p_amount) then raise exception 'المبلغ بالدينار بدون كسور'; end if;
  applied := round(round(p_amount, 2) * round(rate, 2)); -- same value the payments row stores in amount_iqd
  if owed <= 0 then raise exception 'البيعة مسددة بالكامل'; end if;
  if applied > owed then raise exception 'المبلغ أكبر من المتبقي (%)', owed; end if;
  if p_kind = 'payoff' and applied <> owed then raise exception 'التسديد الكامل لازم يساوي المتبقي (%)', owed; end if;

  insert into payments (sale_id, customer_id, kind, amount, currency, fx_rate, paid_on, received_by, notes)
  values (p_sale, s.customer_id, p_kind, p_amount, p_currency, rate, coalesce(p_paid_on, current_date), p_received_by, nullif(p_notes, ''))
  returning id into new_id;

  if applied = owed then update sales set status = 'completed' where id = p_sale; end if;
  return new_id;
end $$;

------------------------------------------------------------------ box guard: no day in the past may go negative
create or replace function public.guard_box()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r jsonb := to_jsonb(new);
  b currency := coalesce(r ->> 'from_currency', r ->> 'currency')::currency;
  d date := coalesce(r ->> 'spent_on', r ->> 'paid_on', r ->> 'entry_date', r ->> 'given_on')::date;
  lowest numeric;
begin
  perform pg_advisory_xact_lock(hashtext('box:' || b));
  -- lowest end-of-day balance from this row's date onward (a backdated outflow must not overdraw an earlier day;
  -- order within a day does not matter)
  select min(cum) into lowest from (
    select entry_date, sum(sum(amount_in - amount_out)) over (order by entry_date) as cum
    from cash_ledger where box = b group by entry_date
  ) l where entry_date >= d;
  if lowest < 0 then
    raise exception 'رصيد صندوق % ما يكفي بتاريخ % أو بعده (ينقص %)',
      case b when 'IQD' then 'الدينار' else 'الدولار' end, d, to_char(-lowest, 'FM999,999,999,990.##');
  end if;
  return new;
end $$;
