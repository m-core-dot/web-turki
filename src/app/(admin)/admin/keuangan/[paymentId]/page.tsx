import Link from "next/link";
import { ArrowLeft, Receipt } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { notFound } from "next/navigation";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { type AdminPayment } from "../actions";

function formatAmount(amount: number | null) {
  return amount === null ? "-" : `Rp ${amount.toLocaleString("id-ID")}`;
}

export default async function PaymentDetailPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const admin = getSupabaseAdminClient();
  const select = "id, registration_number, full_name, program_level, payment_amount, payment_status, payment_submitted_at, proof_file_name, proof_drive_url, proof_storage_path";
  const registrationResult = await admin
    .from("registrations")
    .select(select)
    .eq("registration_number", paymentId)
    .maybeSingle();
  const { data, error } = registrationResult.data
    ? registrationResult
    : await admin.from("registrations").select(select).eq("id", paymentId).maybeSingle();

  if (error || !data) notFound();

  const status = data.payment_status === "verified" || data.payment_status === "paid" ? "verified" : data.payment_status === "partial" ? "partial" : data.payment_status === "rejected" ? "rejected" : data.payment_status === "cancelled" ? "cancelled" : data.payment_status === "proof_submitted" || data.payment_status === "waiting_verification" ? "waiting_verification" : "unpaid";
  const payment: AdminPayment = { id: data.registration_number ?? data.id, registrationId: data.id, transactionDate: "", paymentNumber: "", student: data.full_name, description: "Pembayaran registrasi", category: data.program_level ?? "-", amount: formatAmount(data.payment_amount), dueDate: "-", status };
  const proofUrl = data.proof_drive_url || data.proof_storage_path;
  const proofFileName = data.proof_file_name || "Bukti pembayaran";
  const proofFileId = proofUrl?.match(/[?&]id=([^&]+)/)?.[1] || proofUrl?.match(/\/d\/([^/]+)/)?.[1] || proofUrl;
  const proofPreviewUrl = proofUrl && data.proof_file_name?.toLowerCase().endsWith(".pdf")
    ? `https://drive.google.com/file/d/${encodeURIComponent(proofFileId || "")}/preview`
    : proofFileId
      ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(proofFileId)}&sz=w1200`
      : "";

  return <div className="space-y-6"><Link href="/admin/keuangan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke keuangan</Link><PageHeader title="Detail Pembayaran" description={payment.id} /><Card><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50"><Receipt className="h-6 w-6 text-primary-700" /></div><div className="flex-1"><h2 className="font-semibold">{payment.category}</h2><p className="mt-1 text-sm text-muted">{payment.student}</p></div><StatusBadge status={payment.status} /></div><div className="mt-7 grid gap-5 border-t border-border pt-5 sm:grid-cols-3"><div><p className="text-xs text-muted">Nominal</p><p className="mt-1 text-lg font-bold tabular-nums">{payment.amount}</p></div><div><p className="text-xs text-muted">Jatuh tempo</p><p className="mt-1 text-sm font-medium">{payment.dueDate}</p></div><div><p className="text-xs text-muted">Peserta</p><p className="mt-1 text-sm font-medium">{payment.student}</p></div></div></Card><Card><h2 className="font-semibold">Bukti pembayaran</h2>{proofPreviewUrl ? <div className="mt-4 space-y-3"><p className="text-sm text-muted">{proofFileName}</p><div className="overflow-hidden rounded-lg border border-border bg-white">{proofFileName.toLowerCase().endsWith(".pdf") ? <iframe src={proofPreviewUrl} title="Preview bukti pembayaran" className="h-96 w-full" /> : <img src={proofPreviewUrl} alt="Preview bukti pembayaran" className="max-h-96 w-full object-contain" />}</div><a href={proofUrl ?? "#"} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary-700 hover:underline">Lihat bukti pembayaran di tab baru</a></div> : <p className="mt-2 text-sm text-muted">Belum ada preview bukti pembayaran.</p>}</Card></div>;
}
