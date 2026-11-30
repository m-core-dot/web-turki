alter table public.majors add column if not exists semester_fee numeric(14, 2);
grant select on public.majors to authenticated;
