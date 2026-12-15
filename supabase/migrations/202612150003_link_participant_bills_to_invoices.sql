alter table public.participant_bills
  add column if not exists invoice_id uuid references public.invoices(id) on delete set null;

create index if not exists participant_bills_invoice_id_idx
  on public.participant_bills (invoice_id)
  where invoice_id is not null;
