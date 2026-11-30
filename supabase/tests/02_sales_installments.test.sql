begin;
select plan(16);
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'test-admin@zayona.invalid') on conflict do nothing;
insert into app_admins (user_id) values ('11111111-1111-1111-1111-111111111111') on conflict do nothing;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into products (id, name, category, cash_price) values
  ('10000000-0000-0000-0000-000000000001', 'iPhone', 'electronic', 1000000),
  ('10000000-0000-0000-0000-000000000002', 'كفر', 'accessory', 10000);
-- two batches: the older one is cheaper, so FIFO must take it first
insert into stock_batches (product_id, received_at, qty_received, qty_remaining, unit_cost_iqd) values
  ('10000000-0000-0000-0000-000000000001', '2026-01-01', 1, 1, 700000),
  ('10000000-0000-0000-0000-000000000001', '2026-02-01', 2, 2, 800000),
  ('10000000-0000-0000-0000-000000000002', '2026-01-01', 5, 5, 3000);
insert into installment_plans (id, name, frequency) values ('20000000-0000-0000-0000-000000000001', 'شهري اختبار', 'monthly');
insert into plan_terms (id, plan_id, months) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 10);
insert into customers (id, name) values ('40000000-0000-0000-0000-000000000001', 'عميل'), ('40000000-0000-0000-0000-000000000002', 'موقوف');
update customers set disabled = true where id = '40000000-0000-0000-0000-000000000002';

-- the user's example: 1,000,000 +50%, 10% discount, 350,000 down, monthly x10
create temp table t as select create_sale(jsonb_build_object(
  'kind', 'installment', 'customer_id', '40000000-0000-0000-0000-000000000001', 'sale_date', '2026-11-30',
  'term_id', '30000000-0000-0000-0000-000000000001', 'discount_type', 'percent', 'discount_value', 10, 'down_payment', 350000,
  'items', jsonb_build_array(jsonb_build_object('product_id', '10000000-0000-0000-0000-000000000001', 'qty', 1, 'markup_type', 'percent', 'markup_value', 50)),
  'schedule', (select jsonb_agg(jsonb_build_object('seq', g, 'due_date', ('2026-11-30'::date + make_interval(months => g))::date, 'amount', 100000)) from generate_series(1, 10) g)
)) as id;

select is((select total from sales where id = (select id from t)), 1350000.00, 'total = (1,000,000 + 50%) - 10%');
select is((select cost_iqd from sales where id = (select id from t)), 700000.00, 'FIFO takes the older, cheaper batch');
select is((select qty_remaining from stock_batches where received_at = '2026-01-01' and unit_cost_iqd = 700000), 0, 'older batch emptied');
select is((select remaining from sale_balances where sale_id = (select id from t)), 1000000.00, 'down payment recorded');
select is((select plan_name from sales where id = (select id from t)), 'شهري اختبار', 'plan snapshot frozen on the sale');

select lives_ok($$ select record_payment((select id from t), 'installment', 250000, 'IQD', 1, '2026-12-30', null, null) $$, 'installment payment');
select results_eq($$ select paid_amount from installment_status where sale_id = (select id from t) and seq <= 3 order by seq $$,
                  $$ values (100000.00), (100000.00), (50000.00) $$, 'payments fill the schedule oldest first');
select throws_ok($$ select record_payment((select id from t), 'installment', 800000, 'IQD', 1, null, null, null) $$, 'P0001', null, 'cannot pay more than owed');
select throws_ok($$ select record_payment((select id from t), 'payoff', 100000, 'IQD', 1, null, null, null) $$, 'P0001', null, 'payoff must clear the balance');
select lives_ok($$ select record_payment((select id from t), 'payoff', 500, 'USD', 1500, null, null, null) $$, 'payoff in USD at the day rate');
select is((select status::text from sales where id = (select id from t)), 'completed', 'cleared sale is completed');

select throws_ok($$ select create_sale('{"kind":"cash","customer_id":"40000000-0000-0000-0000-000000000002","items":[{"product_id":"10000000-0000-0000-0000-000000000002","qty":1}]}') $$,
                 'P0001', null, 'disabled customer cannot buy');
select throws_ok($$ select create_sale(jsonb_build_object('kind','installment','customer_id','40000000-0000-0000-0000-000000000001','term_id','30000000-0000-0000-0000-000000000001',
                 'items', jsonb_build_array(jsonb_build_object('product_id','10000000-0000-0000-0000-000000000002','qty',1)),
                 'schedule', jsonb_build_array(jsonb_build_object('seq',1,'due_date','2027-01-01','amount',10000)))) $$,
                 'P0001', null, 'accessories are cash only');

create temp table c as select create_sale('{"kind":"cash","items":[{"product_id":"10000000-0000-0000-0000-000000000001","qty":2}]}') as id;
select is((select cost_iqd from sales where id = (select id from c)), 1600000.00, 'cash sale costs the next batch');
select is((select amount_iqd from payments where sale_id = (select id from c)), 2000000.00, 'cash sale money is recorded');
select throws_ok($$ select create_sale('{"kind":"cash","items":[{"product_id":"10000000-0000-0000-0000-000000000001","qty":1}]}') $$,
                 'P0001', null, 'cannot sell stock that is not there');

select * from finish();
rollback;
