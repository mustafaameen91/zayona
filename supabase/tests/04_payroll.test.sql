begin;
select plan(12);

insert into partners (id, name) values ('60000000-0000-0000-0000-000000000001', 'شريك رواتب');
insert into partner_injections (partner_id, amount) values ('60000000-0000-0000-0000-000000000001', 5000000);
insert into employees (id, name, base_salary, active) values
  ('70000000-0000-0000-0000-000000000001', 'موظف أ', 900000, true),
  ('70000000-0000-0000-0000-000000000002', 'موظف ب', 600000, true);

select throws_ok($$ insert into advances (employee_id, amount, currency, fx_rate) values ('70000000-0000-0000-0000-000000000001', 100, 'USD', 1500) $$,
                 'P0001', null, 'an advance must be in the salary currency');
insert into advances (employee_id, amount) values ('70000000-0000-0000-0000-000000000001', 300000);
select is((select outstanding from advance_balances where employee_id = '70000000-0000-0000-0000-000000000001'), 300000.00, 'advance is owed');

create temp table r as select create_payroll_run('2099-01') as id;
select is((select count(*)::int from payroll_items where run_id = (select id from r) and employee_id in ('70000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000002')), 2, 'one line per active employee');

update payroll_items set bonus = 50000, absent_days = 2, penalty = 10000, advance_deduction = 100000
where run_id = (select id from r) and employee_id = '70000000-0000-0000-0000-000000000001';
select is((select net from payroll_items where run_id = (select id from r) and employee_id = '70000000-0000-0000-0000-000000000001'),
          (900000 + 50000 - 60000 - 10000 - 100000)::numeric(14, 2), 'net = base + bonus − 2 days absence (900,000/30×2) − penalty − advance');

update payroll_items set advance_deduction = 400000 where run_id = (select id from r) and employee_id = '70000000-0000-0000-0000-000000000001';
select throws_ok($$ select approve_payroll_run((select id from r)) $$, 'P0001', null, 'cannot deduct more advance than is owed');
update payroll_items set advance_deduction = 100000 where run_id = (select id from r) and employee_id = '70000000-0000-0000-0000-000000000001';

select lives_ok($$ select approve_payroll_run((select id from r)) $$, 'approves');
select throws_ok($$ update payroll_items set bonus = 1 where run_id = (select id from r) $$, 'P0001', null, 'approved lines are locked');
select is((select outstanding from advance_balances where employee_id = '70000000-0000-0000-0000-000000000001'), 200000.00, 'approved deduction reduces the advance');

create temp table before_box as select balance from box_balances where box = 'IQD';
select lives_ok($$ select pay_payroll_run((select id from r), '2099-01-31') $$, 'pays');
select is((select balance from before_box) - (select balance from box_balances where box = 'IQD'),
          (select sum(net) from payroll_items where run_id = (select id from r)), 'paying takes the net salaries out of the box');

select throws_ok($$ update payroll_runs set status = 'approved' where id = (select id from r) $$, 'P0001', null, 'a paid run cannot be reopened by hand');
select throws_ok($$ delete from payroll_runs where id = (select id from r) $$, 'P0001', null, 'a paid run cannot be deleted');

select * from finish();
rollback;
