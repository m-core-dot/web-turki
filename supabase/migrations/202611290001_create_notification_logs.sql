create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  notification_number text not null unique default ('NTF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  registration_number text,
  recipient text not null,
  template text not null,
  channel text not null default 'WhatsApp',
  status text not null check (status in ('sent', 'failed')),
  sent_at timestamptz not null default now(),
  message_id text,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists notification_logs_status_idx on public.notification_logs(status);
create index if not exists notification_logs_sent_at_idx on public.notification_logs(sent_at desc);
create index if not exists notification_logs_registration_idx on public.notification_logs(registration_number);

alter table public.notification_logs enable row level security;
create policy "authenticated admins can read notification logs"
  on public.notification_logs for select to authenticated using (auth.uid() is not null);
