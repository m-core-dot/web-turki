"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { fetchPayments, verifyPayment, type AdminPayment } from "./actions";
import { verifyParticipantBill } from "./tagihan/actions";

export default function KeuanganPage() {
  const router = useRouter();
  const [items, setItems] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refreshPayments = async () => {
    const result = await fetchPayments();
    if (result.ok) setItems(result.data);
    else setError(result.message);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const result = await fetchPayments();
        if (result.ok) setItems(result.data);
        else setError(result.message);
      } catch {
        setError("Data pembayaran tidak dapat dimuat.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <p className="py-10 text-center text-sm text-muted">Memuat data pembayaran...</p>;
  if (error) return <p className="rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</p>;

  return <AdminTablePage title="Keuangan" description="Kelola tagihan dan verifikasi pembayaran peserta." action={<div className="flex flex-wrap gap-2"><Button type="button" variant="outline" onClick={() => router.push("/admin/keuangan/tagihan")}><Wallet className="h-4 w-4" />Tagihan Diterima</Button><Button type="button" onClick={() => router.push("/admin/invoice")}><Wallet className="h-4 w-4" />Buat Tagihan</Button></div>} data={items} keyExtractor={(item) => `${item.source ?? "reg"}-${item.id}`} filters={[{ key: "status", label: "Status", options: [{ value: "unpaid", label: "Belum Bayar" }, { value: "waiting_verification", label: "Menunggu Verifikasi" }, { value: "verified", label: "Terverifikasi" }, { value: "partial", label: "Sebagian" }] }, { key: "category", label: "Kategori", options: [{ value: "Tagihan Diterima", label: "Tagihan Diterima" }, { value: "Registrasi", label: "Registrasi" }, { value: "Biaya Pendampingan", label: "Biaya Pendampingan" }, { value: "Biaya Administrasi", label: "Biaya Administrasi" }] }]} searchPlaceholder="Cari peserta atau nomor pembayaran..." columns={[
    { key: "transactionDate", label: "Tanggal", render: (item) => <span className="text-muted">{item.transactionDate}</span> },
    { key: "paymentNumber", label: "No. Pembayaran", render: (item) => <span className="font-mono text-xs text-muted">{item.paymentNumber || "-"}</span> },
    { key: "student", label: "Peserta", render: (item) => <span className="font-medium text-foreground">{item.student}</span> },
    { key: "description", label: "Keterangan", render: (item) => <span>{item.description}</span> },
    { key: "category", label: "Kategori", render: (item) => <span>{item.category}</span> },
    { key: "amount", label: "Nominal", render: (item) => <span className="font-medium tabular-nums text-foreground">{item.amount}</span> },
    { key: "status", label: "Status", render: (item) => <StatusBadge status={item.status} /> },
    { key: "actions", label: "", className: "w-12 text-right", render: (item) => <AdminActionMenu viewHref={item.detailHref ?? `/admin/keuangan/${item.id}`} approveLabel="Verifikasi Pembayaran" readOnly={item.source === "bill" ? item.status === "verified" : Boolean(item.paymentNumber)} onConfirmAction={async (action) => { if (item.source === "bill") { const result = await verifyParticipantBill(item.id, action === "approve" ? "verified" : "rejected"); if (!result.ok) throw new Error(result.message); } else { if (action !== "approve") return; const result = await verifyPayment(item.id); if (!result.ok) throw new Error(result.message); } await refreshPayments(); }} /> },
  ]} />;
}



