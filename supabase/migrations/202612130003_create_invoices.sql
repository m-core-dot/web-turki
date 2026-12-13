create sequence if not exists public.invoice_number_seq;

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text unique not null default ('INV-' || to_char(current_date, 'YYYYMM') || '-' || lpad(nextval('public.invoice_number_seq')::text, 5, '0')),
  participant_name text not null,
  program text not null,
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  status text not null default 'unpaid' check (status in ('unpaid', 'waiting_verification', 'verified', 'partial', 'cancelled')),
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  detail text not null,
  price numeric(14,2) not null check (price >= 0),
  created_at timestamptz not null default now()
);

create index if not exists invoices_created_at_idx on public.invoices (created_at desc);
create index if not exists invoices_status_idx on public.invoices (status);
create index if not exists invoice_items_invoice_id_idx on public.invoice_items (invoice_id);

grant usage on schema public to service_role;
grant select, insert, update on public.invoices to service_role;
grant select, insert, update, delete on public.invoice_items to service_role;
grant usage, select on sequence public.invoice_number_seq to service_role;
