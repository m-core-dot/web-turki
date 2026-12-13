"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminInvoice = {
  id: string;
  invoiceNumber: string;
  student: string;
  program: string;
  amount: string;
  status: "unpaid" | "waiting_verification" | "verified" | "partial" | "cancelled";
};

export async function fetchInvoices() {
  const { data, error } = await getSupabaseAdminClient()
    .from("invoices")
    .select("id, invoice_number, participant_name, program, total_amount, status")
    .order("created_at", { ascending: false });
  if (error) return { ok: false as const, message: error.message, data: [] as AdminInvoice[] };
  return { ok: true as const, data: (data ?? []).map((item) => ({
    id: item.id,
    invoiceNumber: item.invoice_number,
    student: item.participant_name,
    program: item.program,
    amount: `Rp ${Number(item.total_amount).toLocaleString("id-ID")}`,
    status: item.status,
  })) };
}

export async function fetchInvoiceDetails(id: string) {
  const admin = getSupabaseAdminClient();
  const { data: invoice, error } = await admin.from("invoices").select("id, invoice_number, participant_name, program, total_amount, status").eq("id", id).maybeSingle();
  if (error || !invoice) return { ok: false as const, message: error?.message || "Invoice tidak ditemukan." };
  const { data: items, error: itemError } = await admin.from("invoice_items").select("detail, price").eq("invoice_id", id).order("created_at", { ascending: true });
  if (itemError) return { ok: false as const, message: itemError.message };
  return { ok: true as const, data: { ...invoice, items: (items ?? []).map((item) => ({ detail: item.detail, price: String(item.price) })) } };
}

export async function createInvoice(input: { name: string; program: string; items: Array<{ detail: string; price: number }> }) {
  const admin = getSupabaseAdminClient();
  const total = input.items.reduce((sum, item) => sum + item.price, 0);
  const { data: invoice, error } = await admin.from("invoices").insert({ participant_name: input.name.trim(), program: input.program.trim(), total_amount: total, status: "unpaid" }).select("id, invoice_number").single();
  if (error || !invoice) return { ok: false as const, message: error?.message || "Invoice gagal disimpan." };
  const { error: itemError } = await admin.from("invoice_items").insert(input.items.map((item) => ({ invoice_id: invoice.id, detail: item.detail.trim(), price: item.price })));
  if (itemError) return { ok: false as const, message: itemError.message };
  return { ok: true as const, id: invoice.id, invoiceNumber: invoice.invoice_number };
}
