grant usage on schema public to authenticated, service_role;
grant select on table public.notification_logs to authenticated;
grant select, insert, update, delete on table public.notification_logs to service_role;

create policy "service role can manage notification logs"
  on public.notification_logs for all to service_role
  using (true)
  with check (true);
