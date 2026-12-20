alter table public.universities
  add column if not exists university_type text not null default 'public'
  check (university_type in ('public', 'private'));
