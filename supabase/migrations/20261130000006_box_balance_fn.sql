-- Opening balance of a box before a date, summed in the database (a client-side sum would be cut off by the API row limit).
create or replace function public.box_balance_before(p_box currency, p_date date)
returns numeric language sql stable security invoker set search_path = public as $$
  select coalesce(sum(amount_in - amount_out), 0) from cash_ledger where box = p_box and entry_date < p_date;
$$;
revoke execute on function public.box_balance_before(currency, date) from public, anon;
