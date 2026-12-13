alter table public.invoices
  alter column invoice_number set default ('INV-' || to_char(current_date, 'YYYYMM') || '-' || lpad(nextval('public.invoice_number_seq')::text, 5, '0'));
