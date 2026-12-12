update public.finance_transactions finance
set category = 'Registrasi',
    description = coalesce(registration.program_level, 'Registrasi'),
    updated_at = now()
from public.registrations registration
where registration.id = finance.registration_id;

create or replace function public.create_finance_transaction_on_approval()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    insert into public.finance_transactions (registration_id, participant_name, description, category, amount, status)
    values (new.id, new.full_name, coalesce(new.program_level, 'Registrasi'), 'Registrasi', coalesce(new.payment_amount, 0),
      case when new.payment_status in ('proof_submitted', 'waiting_verification') then 'waiting_verification' else 'unpaid' end)
    on conflict (registration_id) do update set
      participant_name = excluded.participant_name,
      description = excluded.description,
      category = excluded.category,
      amount = excluded.amount,
      updated_at = now();
  end if;
  return new;
end;
$$;
