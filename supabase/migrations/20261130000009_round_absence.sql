-- Dinars have no fractions: the absence deduction rounds to whole dinars for IQD salaries (cents for USD).
alter table public.payroll_items
  alter column absence_deduction set expression as (round(base_salary / 30 * absent_days, case when currency = 'IQD' then 0 else 2 end)),
  alter column net set expression as (
    base_salary + bonus + incentive_amount + other_additions
    - round(base_salary / 30 * absent_days, case when currency = 'IQD' then 0 else 2 end)
    - penalty - other_deductions - advance_deduction);
