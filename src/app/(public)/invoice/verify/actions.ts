"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function verifyInvoiceNumber(invoiceNumber: string) {
  const normalized = invoiceNumber.trim().toUpperCase();
  if (!normalized) return { ok: false as const, message: "Masukkan nomor invoice terlebih dahulu." };

  const { data, error } = await getSupabaseAdminClient()
    .from("invoices")
    .select("invoice_number")
    .eq("invoice_number", normalized)
    .maybeSingle();

  if (error) return { ok: false as const, message: "Invoice belum dapat diverifikasi. Coba lagi." };
  if (!data) return { ok: false as const, message: "Nomor invoice tidak ditemukan. Periksa kembali nomor yang dimasukkan." };
  return { ok: true as const, invoiceNumber: data.invoice_number };
}
