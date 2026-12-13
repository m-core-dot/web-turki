create table if not exists public.invoice_number_counters (
  invoice_year integer primary key,
  last_number bigint not null default 0 check (last_number >= 0)
);

insert into public.invoice_number_counters (invoice_year, last_number)
select
  left(match.month_stamp, 4)::integer,
  max(match.sequence_number::bigint)
from (
  select
    substring(invoice_number from 'INV-([0-9]{6})-([0-9]{5})$') as month_stamp,
    substring(invoice_number from 'INV-[0-9]{6}-([0-9]{5})$') as sequence_number
  from public.invoices
) as match
where match.month_stamp is not null
  and match.sequence_number is not null
group by left(match.month_stamp, 4)::integer
on conflict (invoice_year) do update
set last_number = greatest(public.invoice_number_counters.last_number, excluded.last_number);

create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  current_year integer := extract(year from current_date)::integer;
  next_number bigint;
begin
  insert into public.invoice_number_counters (invoice_year, last_number)
  values (current_year, 1)
  on conflict (invoice_year) do update
    set last_number = public.invoice_number_counters.last_number + 1
  returning last_number into next_number;

  return 'INV-' || to_char(current_date, 'YYYYMM') || '-' || lpad(next_number::text, 5, '0');
end;
$$;

alter table public.invoices
  alter column invoice_number set default public.next_invoice_number();

grant usage on schema public to service_role;
grant select, insert, update on public.invoice_number_counters to service_role;
grant execute on function public.next_invoice_number() to service_role;
