alter table public.invoices
  add column if not exists finance_transaction_id uuid references public.finance_transactions(id) on delete set null;

create unique index if not exists invoices_finance_transaction_id_idx
  on public.invoices (finance_transaction_id)
  where finance_transaction_id is not null;

grant select, insert, update on public.invoices to service_role;
