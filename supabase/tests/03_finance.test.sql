begin;
select plan(9);

-- start from whatever is already in the boxes, so the test does not depend on other data
create temp table b0 as select box, balance from box_balances;
insert into partners (id, name) values ('50000000-0000-0000-0000-000000000001', 'شريك اختبار');
insert into partner_injections (partner_id, amount) values ('50000000-0000-0000-0000-000000000001', 10000000);
insert into partner_injections (partner_id, amount, currency, fx_rate) values ('50000000-0000-0000-0000-000000000001', 1000, 'USD', 1500);
insert into partner_repayments (partner_id, amount) values ('50000000-0000-0000-0000-000000000001', 2000000);
insert into expenses (type_id, amount) select id, 250000 from expense_types where name = 'إيجار';
insert into box_transfers (from_currency, to_currency, amount_from, amount_to, fx_rate) values ('USD', 'IQD', 400, 600000, 1500);

select is((select balance from box_balances where box = 'IQD') - (select balance from b0 where box = 'IQD'),
          10000000 - 2000000 - 250000 + 600000::numeric, 'IQD box: injection − repayment − expense + exchange in');
select is((select balance from box_balances where box = 'USD') - (select balance from b0 where box = 'USD'),
          1000 - 400::numeric, 'USD box: injection − exchange out');
select is((select owed_iqd from partner_balances where partner_id = '50000000-0000-0000-0000-000000000001'),
          10000000 + 1500000 - 2000000::numeric, 'partner balance counts both currencies at their rates');
select throws_ok($$ update partner_injections set amount = 1 $$, 'P0001', null, 'injections are not edited');
select throws_ok($$ insert into box_transfers (from_currency, to_currency, amount_from, amount_to, fx_rate) values ('IQD', 'IQD', 1, 1, 1) $$,
                 '23514', null, 'a transfer must change currency');
select is((select count(*)::int from cash_ledger where kind like 'transfer%' and ref_id = (select id from box_transfers order by created_at desc limit 1)), 2, 'a transfer is one out and one in');

select throws_ok($$ insert into expenses (type_id, amount) select id, (select balance from box_balances where box = 'IQD') + 1 from expense_types limit 1 $$,
                 'P0001', null, 'an expense cannot take the box below zero');
select throws_ok($$ insert into box_transfers (from_currency, to_currency, amount_from, amount_to, fx_rate)
                    values ('USD', 'IQD', (select balance from box_balances where box = 'USD') + 1, 1, 1500) $$,
                 'P0001', null, 'a transfer cannot overdraw the source box');
select lives_ok($$ insert into expenses (type_id, amount) select id, (select balance from box_balances where box = 'IQD') from expense_types limit 1 $$,
                'spending exactly the balance is allowed');

select * from finish();
rollback;
