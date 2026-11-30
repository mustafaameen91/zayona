-- Everything the dashboard and the daily alert need, in one call. Disabled customers are excluded
-- from sales and overdue figures; collected money counts all payments (it really came in).
create or replace function public.dashboard_stats()
returns jsonb language sql stable security invoker set search_path = public as $$
  with m as (select date_trunc('month', current_date)::date as start),
  s as (
    select coalesce(sum(x.total_iqd), 0) as sales, count(*) as sales_count
    from sales x left join customers c on c.id = x.customer_id
    where x.sale_date >= (select start from m) and x.status <> 'cancelled' and not coalesce(c.disabled, false)
  ),
  p as (select coalesce(sum(amount_iqd), 0) as collected from payments where paid_on >= (select start from m)),
  d as (select coalesce(sum(due_today), 0) as due_today, count(*) filter (where due_today > 0) as due_today_count from collection_list),
  o as (
    select coalesce(sum(overdue_amount), 0) as overdue_amount, count(distinct customer_id) as overdue_customers,
           count(distinct customer_id) filter (where days_late >= (select overdue_alert_days from settings) and not notifications_muted) as alert_customers,
           coalesce(sum(overdue_amount) filter (where days_late >= (select overdue_alert_days from settings) and not notifications_muted), 0) as alert_amount
    from collection_list where overdue_amount > 0
  ),
  l as (select count(*) as low_stock from products pr join product_stock ps on ps.product_id = pr.id where pr.active and ps.qty <= pr.low_stock_threshold)
  select jsonb_build_object(
    'month_sales', s.sales, 'month_sales_count', s.sales_count, 'month_collected', p.collected,
    'due_today', d.due_today, 'due_today_count', d.due_today_count,
    'overdue_amount', o.overdue_amount, 'overdue_customers', o.overdue_customers,
    'alert_customers', o.alert_customers, 'alert_amount', o.alert_amount,
    'alert_days', (select overdue_alert_days from settings),
    'liquidity_alert', (select liquidity_alert_enabled from settings) and s.sales > p.collected,
    'low_stock', l.low_stock,
    'box_iqd', (select balance from box_balances where box = 'IQD'),
    'box_usd', (select balance from box_balances where box = 'USD'))
  from s, p, d, o, l;
$$;
revoke execute on function public.dashboard_stats() from public, anon;
