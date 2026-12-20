-- Cleanup requested by the administrator. Staff and universities are intentionally preserved.
grant delete on table public.participant_documents, public.invoices, public.finance_transactions to service_role;

delete from public.participant_bill_items;
delete from public.invoice_items;
delete from public.university_application_majors;
delete from public.participant_documents;
delete from public.participant_bills;
delete from public.invoices;
delete from public.finance_transactions;
delete from public.alumni;
delete from public.notification_logs;
delete from public.audit_logs;
delete from public.university_applications;
delete from public.registrations;
delete from public.intakes;
delete from public.majors;
delete from public.faculties;
