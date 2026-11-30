-- Phase 5: what to collect today, push subscriptions, and a log so each alert is sent once a day.

-- One row per active installment sale that has money due today or overdue. Disabled customers are left out.
create view public.collection_list with (security_invoker = true) as
select s.id as sale_id, s.number as sale_number, s.plan_name, s.frequency,
       c.id as customer_id, c.name as customer_name, c.phone, c.phone2, c.notifications_muted,
       coalesce(s.rep_id, c.rep_id) as rep_id,
       coalesce(sum(i.amount - i.paid_amount) filter (where i.due_date = current_date), 0) as due_today,
       coalesce(sum(i.amount - i.paid_amount) filter (where i.status = 'overdue'), 0) as overdue_amount,
       count(*) filter (where i.status = 'overdue') as overdue_count,
       min(i.due_date) filter (where i.status = 'overdue') as oldest_overdue,
       coalesce(current_date - min(i.due_date) filter (where i.status = 'overdue'), 0) as days_late
from public.sales s
join public.customers c on c.id = s.customer_id and not c.disabled
join public.installment_status i on i.sale_id = s.id and i.status <> 'paid' and i.due_date <= current_date
where s.kind = 'installment' and s.status = 'active'
group by s.id, c.id;

create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
select public.enable_admin_rls('public.push_subscriptions');

create table public.notification_log (
  kind text not null,
  sent_on date not null default current_date,
  body text,
  primary key (kind, sent_on)
);
select public.enable_admin_rls('public.notification_log');
