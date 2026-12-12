create sequence if not exists public.finance_payment_number_seq;

create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  transaction_date timestamptz not null default now(),
  payment_number text unique,
  participant_name text not null,
  description text not null default 'Pembayaran registrasi',
  category text not null,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'waiting_verification', 'verified', 'rejected', 'partial', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (registration_id)
);

create index if not exists finance_transactions_date_idx on public.finance_transactions (transaction_date desc);
create index if not exists finance_transactions_status_idx on public.finance_transactions (status);

create or replace function public.next_finance_payment_number()
returns text
language plpgsql
as $$
declare
  current_year text := to_char(current_date, 'YYYY');
  next_number bigint;
begin
  next_number := nextval('public.finance_payment_number_seq');
  return 'PAY-' || current_year || '-' || lpad(next_number::text, 5, '0');
end;
$$;

create or replace function public.create_finance_transaction_on_approval()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    insert into public.finance_transactions (registration_id, participant_name, description, category, amount, status)
    values (new.id, new.full_name, 'Pembayaran registrasi', coalesce(new.program_level, 'Registrasi'), coalesce(new.payment_amount, 0),
      case when new.payment_status in ('proof_submitted', 'waiting_verification') then 'waiting_verification' else 'unpaid' end)
    on conflict (registration_id) do update set
      participant_name = excluded.participant_name,
      category = excluded.category,
      amount = excluded.amount,
      updated_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_create_finance_transaction on public.registrations;
create trigger registrations_create_finance_transaction
after update of status on public.registrations
for each row execute function public.create_finance_transaction_on_approval();

grant usage on schema public to service_role;
grant select, insert, update on public.finance_transactions to service_role;
grant usage, select on sequence public.finance_payment_number_seq to service_role;
