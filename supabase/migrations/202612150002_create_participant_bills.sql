create sequence if not exists public.participant_bill_number_seq;

create or replace function public.next_participant_bill_number()
returns text
language plpgsql
as $$
declare
  current_year text := to_char(current_date, 'YYYY');
  next_number bigint;
begin
  next_number := nextval('public.participant_bill_number_seq');
  return 'BILL-' || current_year || '-' || lpad(next_number::text, 5, '0');
end;
$$;

create table if not exists public.participant_bills (
  id uuid primary key default gen_random_uuid(),
  bill_number text not null unique,
  application_id uuid references public.university_applications(id) on delete set null,
  registration_number text not null,
  participant_name text not null,
  university_name text,
  accepted_major text,
  title text not null default 'Tagihan Daftar Ulang & Keberangkatan',
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  due_date date,
  notes text,
  status text not null default 'unpaid' check (status in ('unpaid', 'waiting_verification', 'verified', 'rejected')),
  proof_file_name text,
  proof_url text,
  proof_drive_file_id text,
  proof_uploaded_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists participant_bills_reg_idx on public.participant_bills (registration_number);
create index if not exists participant_bills_app_idx on public.participant_bills (application_id);
create index if not exists participant_bills_status_idx on public.participant_bills (status);

create table if not exists public.participant_bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.participant_bills(id) on delete cascade,
  item_key text not null default 'custom',
  label text not null,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists participant_bill_items_bill_idx on public.participant_bill_items (bill_id, sort_order);

grant usage on schema public to service_role;
grant select, insert, update, delete on public.participant_bills to service_role;
grant select, insert, update, delete on public.participant_bill_items to service_role;
grant usage, select on sequence public.participant_bill_number_seq to service_role;
