"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { PaymentStatus } from "@/types";

export type AdminPayment = {
  id: string;
  student: string;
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
    .from("registrations")
    .select("id, registration_number, full_name, program_level, payment_amount, payment_status, payment_submitted_at")
    .not("payment_amount", "is", null)
    .order("payment_submitted_at", { ascending: false, nullsFirst: false });

  if (error) return { ok: false as const, message: error.message, data: [] as AdminPayment[] };

  return {
    ok: true as const,
    data: (data ?? []).map((item) => ({
      id: item.registration_number ?? item.id,
      student: item.full_name,
      category: item.program_level ?? "-",
      amount: formatAmount(item.payment_amount),
      dueDate: "-",
      status: mapPaymentStatus(item.payment_status),
    })),
  };
}
