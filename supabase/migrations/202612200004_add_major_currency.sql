alter table public.majors
  add column if not exists currency text not null default 'TRY'
  check (currency in ('TRY', 'USD'));
