-- Run: npx supabase test db
begin;
select plan(10);
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111', 'test-admin@zayona.invalid') on conflict do nothing;
insert into app_admins (user_id) values ('11111111-1111-1111-1111-111111111111') on conflict do nothing;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

insert into products (id, name, category, cash_price) values ('00000000-0000-0000-0000-000000000001', 'iPhone', 'electronic', 1000000);
insert into suppliers (id, name) values ('00000000-0000-0000-0000-0000000000a1', 'مورد');
insert into partners (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'شريك اختبار 1');
insert into purchase_orders (id, supplier_id, currency, fx_rate, payment)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'USD', 1480, 'cash');
insert into purchase_order_items (purchase_order_id, product_id, qty, unit_cost, serials)
  values ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000001', 3, 600, '{IMEI1, IMEI2}');

select throws_ok($$ select receive_purchase_order('00000000-0000-0000-0000-0000000000b1') $$, 'P0001', null, 'a cash order cannot be received when the USD box is short')
  where (select balance from box_balances where box = 'USD') < 1800;
select pass('USD box already had enough') where (select balance from box_balances where box = 'USD') >= 1800;
insert into partner_injections (partner_id, amount, currency, fx_rate) values ('00000000-0000-0000-0000-0000000000c1', 1800, 'USD', 1480);
select lives_ok($$ select receive_purchase_order('00000000-0000-0000-0000-0000000000b1') $$, 'receives a draft order once the box can pay');
select is((select unit_cost_iqd from stock_batches where product_id = '00000000-0000-0000-0000-000000000001'), 888000.00, 'batch cost is frozen in IQD at the order rate');
select is((select qty from product_stock where product_id = '00000000-0000-0000-0000-000000000001'), 3, 'stock counts the batch');
select is((select count(*)::int from stock_units where product_id = '00000000-0000-0000-0000-000000000001'), 2, 'one unit per entered serial');
select is((select balance_iqd from supplier_balances where supplier_id = '00000000-0000-0000-0000-0000000000a1')::numeric, 0::numeric, 'a cash order leaves the supplier balance at zero');
select throws_ok($$ select receive_purchase_order('00000000-0000-0000-0000-0000000000b1') $$, 'P0001', null, 'cannot receive twice');
select throws_ok($$ update purchase_order_items set qty = 5 where purchase_order_id = '00000000-0000-0000-0000-0000000000b1' $$, 'P0001', null, 'received lines are locked');

select throws_ok($$ update purchase_orders set status = 'draft' where id = '00000000-0000-0000-0000-0000000000b1' $$, 'P0001', null, 'a received order cannot go back to draft');
insert into purchase_orders (id, supplier_id, payment) values ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a1', 'credit');
select throws_ok($$ update purchase_orders set status = 'received' where id = '00000000-0000-0000-0000-0000000000b2' $$, 'P0001', null, 'a draft cannot be marked received by hand');

select * from finish();
rollback;
