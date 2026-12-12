import Link from "next/link";
import { ArrowLeft, Check, Receipt } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { notFound } from "next/navigation";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { type AdminPayment } from "../actions";
import { VerifyPaymentButton } from "./verify-button";

function formatAmount(amount: number | null) {
  return amount === null ? "-" : `Rp ${amount.toLocaleString("id-ID")}`;
}

export default async function PaymentDetailPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const admin = getSupabaseAdminClient();
  const { data: transaction, error: transactionError } = await admin
    .from("finance_transactions")
    .select("id, registration_id, transaction_date, payment_number, participant_name, description, category, amount, status")
    .eq("id", paymentId)
    .maybeSingle();

  if (transactionError || !transaction) notFound();

  const { data: registration } = await admin
    .from("registrations")
    .select("registration_number, proof_file_name, proof_drive_url, proof_storage_path")
    .eq("id", transaction.registration_id)
    .maybeSingle();

  const payment: AdminPayment = {
    id: transaction.id,
    registrationId: transaction.registration_id,
    transactionDate: new Date(transaction.transaction_date).toLocaleDateString("id-ID"),
    paymentNumber: transaction.payment_number ?? "",
    student: transaction.participant_name,
    description: transaction.description,
    category: transaction.category,
    amount: formatAmount(transaction.amount),
    dueDate: "-",
    status: transaction.status,
  };
  const proofUrl = registration?.proof_drive_url || registration?.proof_storage_path;
  const proofFileName = registration?.proof_file_name || "Bukti pembayaran";
  const proofFileId = proofUrl?.match(/[?&]id=([^&]+)/)?.[1] || proofUrl?.match(/\/d\/([^/]+)/)?.[1] || proofUrl;
  const proofPreviewUrl = proofUrl && registration?.proof_file_name?.toLowerCase().endsWith(".pdf")
    ? `https://drive.google.com/file/d/${encodeURIComponent(proofFileId || "")}/preview`
    : proofFileId
      ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(proofFileId)}&sz=w1200`
      : "";

  return <div className="space-y-6"><Link href="/admin/keuangan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke keuangan</Link><PageHeader title="Detail Pembayaran" description={payment.id} /><Card><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50"><Receipt className="h-6 w-6 text-primary-700" /></div><div className="flex-1"><h2 className="font-semibold">{payment.category}</h2><p className="mt-1 text-sm text-muted">{payment.student}</p></div><StatusBadge status={payment.status} /><VerifyPaymentButton transactionId={payment.id} disabled={Boolean(payment.paymentNumber)} /></div><div className="mt-7 grid gap-5 border-t border-border pt-5 sm:grid-cols-3"><div><p className="text-xs text-muted">Nominal</p><p className="mt-1 text-lg font-bold tabular-nums">{payment.amount}</p></div><div><p className="text-xs text-muted">Jatuh tempo</p><p className="mt-1 text-sm font-medium">{payment.dueDate}</p></div><div><p className="text-xs text-muted">Peserta</p><p className="mt-1 text-sm font-medium">{payment.student}</p></div></div></Card><Card><h2 className="font-semibold">Bukti pembayaran</h2>{proofPreviewUrl ? <div className="mt-4 space-y-3"><p className="text-sm text-muted">{proofFileName}</p><div className="overflow-hidden rounded-lg border border-border bg-white">{proofFileName.toLowerCase().endsWith(".pdf") ? <iframe src={proofPreviewUrl} title="Preview bukti pembayaran" className="h-96 w-full" /> : <img src={proofPreviewUrl} alt="Preview bukti pembayaran" className="max-h-96 w-full object-contain" />}</div><a href={proofUrl ?? "#"} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary-700 hover:underline">Lihat bukti pembayaran di tab baru</a></div> : <p className="mt-2 text-sm text-muted">Belum ada preview bukti pembayaran.</p>}</Card></div>;
}
