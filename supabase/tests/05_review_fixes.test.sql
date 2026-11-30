begin;
select plan(10);
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'test-admin@zayona.invalid') on conflict do nothing;
insert into app_admins (user_id) values ('11111111-1111-1111-1111-111111111111') on conflict do nothing;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into products (id, name, category, cash_price) values ('a0000000-0000-0000-0000-000000000001', 'هاتف IMEI', 'electronic', 1500000);
insert into stock_batches (id, product_id, received_at, qty_received, qty_remaining, unit_cost_iqd) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', '2026-01-01', 3, 3, 1000000);
-- 3 pieces, 2 of them carry an IMEI
insert into stock_units (id, product_id, batch_id, serial) values
  ('c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'TEST-IMEI-1'),
  ('c0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'TEST-IMEI-2');

select throws_ok($$ select create_sale('{"kind":"cash","items":[{"product_id":"a0000000-0000-0000-0000-000000000001","qty":2}]}') $$,
                 'P0001', null, 'pieces with an IMEI cannot leave without picking it');
select lives_ok($$ select create_sale('{"kind":"cash","items":[{"product_id":"a0000000-0000-0000-0000-000000000001","qty":1}]}') $$,
                'the one piece without an IMEI sells by FIFO');
create temp table u as select create_sale('{"kind":"cash","currency":"USD","fx_rate":1500,"items":[{"product_id":"a0000000-0000-0000-0000-000000000001","qty":1,"stock_unit_id":"c0000000-0000-0000-0000-000000000001"}]}') as id;
select is((select sold from stock_units where id = 'c0000000-0000-0000-0000-000000000001'), true, 'picked IMEI is marked sold');
select is((select qty_remaining from stock_batches where id = 'b0000000-0000-0000-0000-000000000001'), 1, 'batch count matches the one IMEI left');
select is((select remaining from sale_balances where sale_id = (select id from u)), 0::numeric, 'a USD cash sale is fully paid in its own currency');

-- installment sale with a fractional fixed markup: SQL rounds it like the app does
insert into installment_plans (id, name, frequency) values ('d0000000-0000-0000-0000-000000000001', 'خطة مراجعة', 'monthly');
insert into plan_terms (id, plan_id, months) values ('e0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001', 2);
insert into customers (id, name) values ('f0000000-0000-0000-0000-000000000001', 'عميل مراجعة');
create temp table s as select create_sale(jsonb_build_object('kind','installment','customer_id','f0000000-0000-0000-0000-000000000001','sale_date','2026-11-30',
  'term_id','e0000000-0000-0000-0000-000000000001',
  'items', jsonb_build_array(jsonb_build_object('product_id','a0000000-0000-0000-0000-000000000001','qty',1,'markup_type','fixed','markup_value',25000.5,'stock_unit_id','c0000000-0000-0000-0000-000000000002')),
  'schedule', jsonb_build_array(jsonb_build_object('seq',1,'due_date','2026-12-30','amount',762500), jsonb_build_object('seq',2,'due_date','2027-01-30','amount',762501)))) as id;
select is((select total from sales where id = (select id from s)), 1525001.00, 'fixed markup 25000.5 rounds to whole dinars on both sides');

select throws_ok($$ select record_payment((select id from s), 'installment', 1000.5, 'IQD', 1, null, null, null) $$, 'P0001', null, 'no fractions of a dinar');
select lives_ok($$ select record_payment((select id from s), 'installment', 10.37, 'USD', 1480, null, null, null) $$, 'USD payment');
select is((select amount_iqd from payments where sale_id = (select id from s) and currency = 'USD'), 15348::numeric, 'its IQD value is stored in whole dinars');

-- backdated outflow may not overdraw an earlier day
select throws_ok($$ insert into expenses (type_id, amount, spent_on) select id, 1, '2000-01-01' from expense_types limit 1 $$,
                 'P0001', null, 'an expense dated before any money came in is refused');

select * from finish();
rollback;
