-- Security review follow-ups: money, stock and status rows can change only through their intended functions.

------------------------------------------------------------------ purchase orders
-- A received or cancelled order is final. Only receive_purchase_order may move draft → received;
-- the app may still move draft → cancelled.
create or replace function public.guard_po_status()
returns trigger language plpgsql as $$
begin
  if old.status <> 'draft' then raise exception 'أمر الشراء مستلم أو ملغي، ما يتعدل'; end if;
  if new.status = 'received' and current_setting('app.po_receive', true) is distinct from 'on' then
    raise exception 'الاستلام يكون من زر «استلام للمخزن» بس';
  end if;
  return new;
end $$;
create trigger guard_status before update on public.purchase_orders for each row execute function public.guard_po_status();

create or replace function public.receive_purchase_order(po_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  po purchase_orders%rowtype;
  item purchase_order_items%rowtype;
  new_batch uuid;
  total numeric;
begin
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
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

  perform set_config('app.po_receive', 'on', true);
  update purchase_orders set status = 'received', received_at = now() where id = po_id;
  perform set_config('app.po_receive', 'off', true);

  if po.payment = 'cash' then
    select t.total into total from purchase_order_totals t where t.id = po_id;
    if total > 0 then
      insert into supplier_payments (supplier_id, purchase_order_id, amount, currency, fx_rate, notes)
      values (po.supplier_id, po_id, total, po.currency, po.fx_rate, 'دفع نقدي لأمر الشراء رقم ' || po.number);
    end if;
  end if;
end $$;
revoke execute on function public.receive_purchase_order(uuid) from public, anon;
grant execute on function public.receive_purchase_order(uuid) to authenticated;

------------------------------------------------------------------ payroll runs
-- Status moves only through approve / reopen / pay, and a paid run never changes again.
create or replace function public.guard_payroll_status()
returns trigger language plpgsql as $$
begin
  if old.status = 'paid' then raise exception 'المسير مدفوع، ما يتعدل'; end if;
  if new.status is distinct from old.status and current_setting('app.payroll_transition', true) is distinct from 'on' then
    raise exception 'حالة المسير تتغير من أزرار الاعتماد والدفع بس';
  end if;
  return new;
end $$;
create trigger guard_status before update on public.payroll_runs for each row execute function public.guard_payroll_status();
-- deleting a run would cascade into its locked lines; only drafts may go
create or replace function public.guard_payroll_delete()
returns trigger language plpgsql as $$
begin
  if old.status <> 'draft' then raise exception 'بس المسير المسودة ينحذف'; end if;
  return old;
end $$;
create trigger guard_delete before delete on public.payroll_runs for each row execute function public.guard_payroll_delete();

create or replace function public.approve_payroll_run(p_run uuid)
returns void language plpgsql set search_path = public as $$
declare bad record;
begin
  perform 1 from payroll_runs where id = p_run and status = 'draft' for update;
  if not found then raise exception 'المسير مو مسودة'; end if;
  select i.employee_name, i.advance_deduction, b.outstanding into bad
  from payroll_items i join advance_balances b on b.employee_id = i.employee_id
  where i.run_id = p_run and i.advance_deduction > b.outstanding limit 1;
  if found then
    raise exception 'خصم سلفة % (%) أكبر من الباقي عليه (%)', bad.employee_name, bad.advance_deduction, bad.outstanding;
  end if;
  if exists (select 1 from payroll_items where run_id = p_run and net < 0) then
    raise exception 'أكو موظف صافي راتبه بالسالب';
  end if;
  perform set_config('app.payroll_transition', 'on', true);
  update payroll_runs set status = 'approved', approved_at = now() where id = p_run;
  perform set_config('app.payroll_transition', 'off', true);
end $$;

create or replace function public.reopen_payroll_run(p_run uuid)
returns void language plpgsql set search_path = public as $$
begin
  perform set_config('app.payroll_transition', 'on', true);
  update payroll_runs set status = 'draft', approved_at = null where id = p_run and status = 'approved';
  perform set_config('app.payroll_transition', 'off', true);
  if not found then raise exception 'بس المسير المعتمد يرجع مسودة'; end if;
end $$;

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
  for t in select currency, sum(net) as total from payroll_items where run_id = p_run group by currency having sum(net) > 0 loop
    insert into expenses (type_id, spent_on, amount, currency, fx_rate, notes, payroll_run_id)
    values (salary_type, coalesce(p_date, current_date), t.total, t.currency,
            case when t.currency = 'USD' then (select default_usd_rate from settings) else 1 end,
            'رواتب شهر ' || r.period, p_run);
  end loop;
  perform set_config('app.payroll_transition', 'on', true);
  update payroll_runs set status = 'paid', paid_at = now(), pay_date = coalesce(p_date, current_date) where id = p_run;
  perform set_config('app.payroll_transition', 'off', true);
end $$;

------------------------------------------------------------------ money and stock rows are history
create trigger frozen before update on public.expenses for each row execute function public.forbid_update();
revoke delete on public.expenses, public.supplier_payments, public.partner_injections, public.partner_repayments,
  public.box_transfers, public.advances, public.opening_balances from authenticated;
-- stock moves only through receive_purchase_order and create_sale (both SECURITY DEFINER)
revoke insert, update, delete on public.stock_batches, public.stock_units from authenticated;

------------------------------------------------------------------ anon gets nothing at all
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

------------------------------------------------------------------ storage accepts only what the app uploads
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic'], file_size_limit = 5242880 where id = 'products';
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'], file_size_limit = 8388608 where id in ('customer-docs', 'receipts');
