create sequence if not exists public.alumni_number_seq;

create or replace function public.next_alumni_number()
returns text
language plpgsql
as $$
declare
  current_year text := to_char(current_date, 'YYYY');
  next_number bigint;
begin
  next_number := nextval('public.alumni_number_seq');
  return 'ALM-' || current_year || '-' || lpad(next_number::text, 5, '0');
end;
$$;

create table if not exists public.alumni (
  id uuid primary key default gen_random_uuid(),
  alumni_number text not null unique,
  bill_id uuid unique references public.participant_bills(id) on delete set null,
  registration_id uuid references public.registrations(id) on delete set null,
  registration_number text not null,
  full_name text not null,
  email text,
  university_name text not null,
  accepted_major text,
  graduation_year text not null,
  study_status text not null default 'Sedang Berjalan' check (study_status in ('Lulus', 'Sedang Berjalan')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists alumni_created_idx on public.alumni (created_at desc);

grant usage on schema public to service_role;
grant select, insert, update, delete on public.alumni to service_role;
grant usage, select on sequence public.alumni_number_seq to service_role;
