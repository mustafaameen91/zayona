-- One report for any date range [p_from, p_to]. Sales figures leave out disabled customers;
-- money figures (collected, expenses, partners) count everything that really moved.
create or replace function public.report_summary(p_from date, p_to date)
returns jsonb language sql stable security invoker set search_path = public as $$
  with s as (
    select x.* from sales x left join customers c on c.id = x.customer_id
    where x.sale_date between p_from and p_to and x.status <> 'cancelled' and not coalesce(c.disabled, false)
  ),
  items as (
    select si.*, p.category, s.fx_rate, s.kind, s.rep_id, s.total as sale_total, s.subtotal as sale_subtotal
    from sale_items si join s on s.id = si.sale_id join products p on p.id = si.product_id
  )
  select jsonb_build_object(
    'sales', (select jsonb_build_object('count', count(*), 'total', coalesce(sum(total_iqd), 0), 'cost', coalesce(sum(cost_iqd), 0),
                                        'profit', coalesce(sum(total_iqd - cost_iqd), 0), 'discounts', coalesce(sum(discount_amount * fx_rate), 0)) from s),
    'by_kind', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'count', n, 'total', t, 'profit', pr)), '[]') from
                (select kind, count(*) n, sum(total_iqd) t, sum(total_iqd - cost_iqd) pr from s group by kind) k),
    -- line value after the sale's discount, spread in proportion to the line
    'by_category', (select coalesce(jsonb_agg(jsonb_build_object('category', category, 'units', u, 'total', t, 'cost', c)), '[]') from
                (select category, sum(qty) u,
                        round(sum(line_total * fx_rate * case when sale_subtotal > 0 then sale_total / sale_subtotal else 1 end)) t,
                        sum(cost_iqd) c
                 from items group by category) k),
    'by_plan', (select coalesce(jsonb_agg(jsonb_build_object('plan', plan_name, 'count', n, 'total', t, 'down', d) order by t desc), '[]') from
                (select plan_name, count(*) n, sum(total_iqd) t, sum(down_payment) d from s where kind = 'installment' group by plan_name) k),
    'by_rep', (select coalesce(jsonb_agg(jsonb_build_object('rep', e.name, 'devices', k.devices, 'count', k.n, 'total', k.t) order by k.devices desc), '[]') from
                (select s.rep_id, count(distinct s.id) n, sum(s.total_iqd) t,
                        (select coalesce(sum(i.qty), 0) from items i where i.rep_id = s.rep_id and i.category <> 'accessory') devices
                 from s where s.rep_id is not null group by s.rep_id) k join employees e on e.id = k.rep_id),
    'collected', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'total', t)), '[]') from
                (select kind, sum(amount_iqd) t from payments where paid_on between p_from and p_to group by kind) k),
    'expenses', (select coalesce(jsonb_agg(jsonb_build_object('type', name, 'total', t) order by t desc), '[]') from
                (select et.name, sum(e.amount_iqd) t from expenses e join expense_types et on et.id = e.type_id
                 where e.spent_on between p_from and p_to group by et.name) k),
    'advances', (select coalesce(sum(amount_iqd), 0) from advances where given_on between p_from and p_to),
    'supplier_payments', (select coalesce(sum(amount_iqd), 0) from supplier_payments where paid_on between p_from and p_to),
    'injections', (select coalesce(sum(amount_iqd), 0) from partner_injections where entry_date between p_from and p_to),
    'repayments', (select coalesce(sum(amount_iqd), 0) from partner_repayments where entry_date between p_from and p_to),
    'outstanding', (select coalesce(sum(b.remaining), 0) from sale_balances b join customers c on c.id = b.customer_id
                    where b.kind = 'installment' and b.status = 'active' and not c.disabled),
    'overdue', (select coalesce(sum(overdue_amount), 0) from collection_list)
  );
$$;
revoke execute on function public.report_summary(date, date) from public, anon;
