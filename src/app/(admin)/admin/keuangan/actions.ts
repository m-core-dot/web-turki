"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { PaymentStatus } from "@/types";

export type AdminPayment = {
  id: string;
  registrationId: string;
  transactionDate: string;
  paymentNumber: string;
  student: string;
  description: string;
  category: string;
  amount: string;
  dueDate: string;
  status: PaymentStatus;
  source?: "registration" | "bill";
  detailHref?: string;
  sortTimestamp?: number;
};

const formatAmount = (amount: number | null) =>
  amount === null ? "-" : `Rp ${amount.toLocaleString("id-ID")}`;

function mapPaymentStatus(status: string | null): PaymentStatus {
  if (status === "verified" || status === "paid") return "verified";
  if (status === "partial") return "partial";
  if (status === "rejected") return "rejected";
  if (status === "cancelled") return "cancelled";
  if (status === "proof_submitted" || status === "waiting_verification") return "waiting_verification";
  return "unpaid";
}

export async function fetchPayments() {
  const admin = getSupabaseAdminClient();
  const [{ data, error }, { data: billsData }] = await Promise.all([
    admin
      .from("finance_transactions")
      .select("id, registration_id, transaction_date, payment_number, participant_name, description, category, amount, status")
      .order("transaction_date", { ascending: false }),
    admin
      .from("participant_bills")
      .select("id, bill_number, registration_number, participant_name, university_name, title, total_amount, due_date, status, created_at")
      .order("created_at", { ascending: false }),
  ]);

  if (error) return { ok: false as const, message: error.message, data: [] as AdminPayment[] };

  const registrationRows: AdminPayment[] = (data ?? []).map((item) => ({
    id: item.id,
    registrationId: item.registration_id,
    transactionDate: new Date(item.transaction_date).toLocaleDateString("id-ID"),
    paymentNumber: item.payment_number ?? "",
    student: item.participant_name,
    description: item.description,
    category: item.category,
    amount: formatAmount(item.amount),
    dueDate: "-",
    status: mapPaymentStatus(item.status),
    source: "registration",
    detailHref: `/admin/keuangan/${item.id}`,
    sortTimestamp: new Date(item.transaction_date).getTime(),
  }));

  const billRows: AdminPayment[] = (billsData ?? []).map((bill) => ({
    id: bill.id,
    registrationId: bill.registration_number,
    transactionDate: new Date(bill.created_at).toLocaleDateString("id-ID"),
    paymentNumber: bill.bill_number,
    student: bill.participant_name,
    description: bill.university_name ? `${bill.title} — ${bill.university_name}` : bill.title,
    category: "Tagihan Diterima",
    amount: formatAmount(Number(bill.total_amount ?? 0)),
    dueDate: bill.due_date ? new Date(bill.due_date).toLocaleDateString("id-ID") : "-",
    status: mapPaymentStatus(bill.status),
    source: "bill",
    detailHref: "/admin/keuangan/tagihan",
    sortTimestamp: new Date(bill.created_at).getTime(),
  }));

  const combined = [...billRows, ...registrationRows].sort(
    (a, b) => (b.sortTimestamp ?? 0) - (a.sortTimestamp ?? 0)
  );

  return {
    ok: true as const,
    data: combined,
  };
}

export async function verifyPayment(transactionId: string) {
  const admin = getSupabaseAdminClient();
  const { data: transaction, error: transactionError } = await admin
    .from("finance_transactions")
    .select("id, registration_id, payment_number, participant_name, description, amount, status")
    .eq("id", transactionId)
    .maybeSingle();
  if (transactionError || !transaction) return { ok: false as const, message: transactionError?.message || "Transaksi tidak ditemukan." };
  if (transaction.payment_number) return { ok: false as const, message: "Pembayaran ini sudah diverifikasi." };

  const paymentNumber = await admin.rpc("next_finance_payment_number");
  if (paymentNumber.error) return { ok: false as const, message: paymentNumber.error.message };
  const { data: updatedTransaction, error } = await admin
    .from("finance_transactions")
    .update({ payment_number: paymentNumber.data, status: "verified", updated_at: new Date().toISOString() })
    .eq("id", transactionId)
    .is("payment_number", null)
    .select("id")
    .maybeSingle();
  if (error || !updatedTransaction) return { ok: false as const, message: error?.message || "Pembayaran gagal diverifikasi." };

  const { data: registration, error: registrationError } = await admin
    .from("registrations")
    .select("registration_number, whatsapp_phone, full_name, program_level")
    .eq("id", transaction.registration_id)
    .maybeSingle();
  if (registrationError || !registration) return { ok: false as const, message: registrationError?.message || "Data peserta tidak ditemukan." };

  const { data: existingInvoice, error: existingInvoiceError } = await admin
    .from("invoices")
    .select("id, invoice_number")
    .eq("finance_transaction_id", transaction.id)
    .maybeSingle();
  if (existingInvoiceError) return { ok: false as const, message: existingInvoiceError.message };

  let invoice = existingInvoice;
  if (!invoice) {
    const { data: createdInvoice, error: invoiceError } = await admin
      .from("invoices")
      .insert({
        finance_transaction_id: transaction.id,
        participant_name: registration.full_name || transaction.participant_name,
        program: registration.program_level || "Registrasi",
        total_amount: transaction.amount,
        status: "verified",
      })
      .select("id, invoice_number")
      .single();
    if (invoiceError || !createdInvoice) return { ok: false as const, message: invoiceError?.message || "Invoice gagal dibuat." };
    invoice = createdInvoice;
  }

  if (!existingInvoice) {
    const { error: itemError } = await admin.from("invoice_items").insert({
      invoice_id: invoice.id,
      detail: transaction.description || "Pembayaran registrasi",
      price: transaction.amount,
    });
    if (itemError) return { ok: false as const, message: itemError.message };
  }

  const { sendInvoiceWhatsApp } = await import("@/lib/omnichat");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://portal-turki.vercel.app";
  const notification = await sendInvoiceWhatsApp({
    phone: registration.whatsapp_phone,
    participantName: registration.full_name || transaction.participant_name,
    invoiceNumber: invoice.invoice_number,
    invoiceUrl: `${appUrl}/invoice/verify/${encodeURIComponent(invoice.invoice_number)}`,
    registrationNumber: registration.registration_number,
  });

  revalidatePath("/admin/keuangan");
  revalidatePath("/admin/invoice");
  revalidatePath(`/admin/keuangan/${transactionId}`);
  return { ok: true as const, paymentNumber: paymentNumber.data as string, invoiceNumber: invoice.invoice_number, notificationSent: notification.ok };
}
