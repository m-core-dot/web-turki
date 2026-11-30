create table if not exists public.university_applications (
  id uuid primary key default gen_random_uuid(),
  application_number text not null unique default ('APP-' || extract(year from now())::text || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  registration_number text not null references public.registrations(registration_number) on delete cascade,
  intake_id uuid not null references public.intakes(id) on delete restrict,
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'sent_to_university', 'accepted', 'rejected', 'cancelled')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.university_application_majors (
  application_id uuid not null references public.university_applications(id) on delete cascade,
  major_id uuid not null references public.majors(id) on delete restrict,
  preference_order integer not null check (preference_order between 1 and 5),
  primary key (application_id, major_id),
  unique (application_id, preference_order)
);

create index if not exists university_applications_registration_idx on public.university_applications(registration_number);
create index if not exists university_applications_status_idx on public.university_applications(status);
create index if not exists university_application_majors_major_idx on public.university_application_majors(major_id);
grant select on public.university_applications, public.university_application_majors to authenticated;
grant select, insert, update, delete on public.university_applications, public.university_application_majors to service_role;
alter table public.university_applications enable row level security;
alter table public.university_application_majors enable row level security;
create policy "authenticated users can read applications" on public.university_applications for select to authenticated using (true);
create policy "authenticated users can read application majors" on public.university_application_majors for select to authenticated using (true);
create policy "service role manages applications" on public.university_applications for all to service_role using (true) with check (true);
create policy "service role manages application majors" on public.university_application_majors for all to service_role using (true) with check (true);
