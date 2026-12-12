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
  const { data, error } = await getSupabaseAdminClient()
    .from("finance_transactions")
    .select("id, registration_id, transaction_date, payment_number, participant_name, description, category, amount, status")
    .order("transaction_date", { ascending: false });

  if (error) return { ok: false as const, message: error.message, data: [] as AdminPayment[] };

  return {
    ok: true as const,
    data: (data ?? []).map((item) => ({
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
    })),
  };
}

export async function verifyPayment(transactionId: string) {
  const admin = getSupabaseAdminClient();
  const paymentNumber = await admin.rpc("next_finance_payment_number");
  if (paymentNumber.error) return { ok: false as const, message: paymentNumber.error.message };
  const { error } = await admin
    .from("finance_transactions")
    .update({ payment_number: paymentNumber.data, status: "verified", updated_at: new Date().toISOString() })
    .eq("id", transactionId)
    .is("payment_number", null);
  if (error) return { ok: false as const, message: error.message };
  revalidatePath("/admin/keuangan");
  revalidatePath(`/admin/keuangan/${transactionId}`);
  return { ok: true as const, paymentNumber: paymentNumber.data as string };
}
