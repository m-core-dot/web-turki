"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock3, CreditCard, ExternalLink, Receipt, UploadCloud, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FileUpload } from "@/components/ui/file-upload";
import { toast } from "@/components/ui/toast";
import { getStudentBills, uploadBillPaymentProof, type StudentBill } from "./actions";

const statusMeta: Record<
  StudentBill["status"],
  { label: string; variant: "warning" | "info" | "success" | "danger"; icon: typeof Clock3 }
> = {
  unpaid: { label: "Belum bayar", variant: "warning", icon: Clock3 },
  waiting_verification: { label: "Menunggu verifikasi", variant: "info", icon: Clock3 },
  verified: { label: "Lunas", variant: "success", icon: CheckCircle2 },
  rejected: { label: "Bukti ditolak", variant: "danger", icon: XCircle },
};

function formatRp(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export default function PembayaranPage() {
  const [bills, setBills] = useState<StudentBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState<StudentBill | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lockRef = useRef(false);

  const reload = async () => {
    const result = await getStudentBills();
    if (!result.ok) {
      toast({ title: "Gagal memuat tagihan", description: result.message, variant: "danger" });
    }
    setBills(result.data);
  };

  useEffect(() => {
    let active = true;
    getStudentBills()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          toast({ title: "Gagal memuat tagihan", description: result.message, variant: "danger" });
        }
        setBills(result.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitProof = async () => {
    if (lockRef.current || submitting || !selectedBill || !proofFile) return;
    lockRef.current = true;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", proofFile);
      const result = await uploadBillPaymentProof(selectedBill.id, formData);
      if (!result.ok) {
        toast({ title: "Gagal mengunggah bukti", description: result.message, variant: "danger" });
        return;
      }
      toast({
        title: "Bukti pembayaran terkirim",
        description: "Admin keuangan akan segera memverifikasi pembayaranmu.",
        variant: "success",
      });
      setSelectedBill(null);
      setProofFile(null);
      await reload();
    } finally {
      lockRef.current = false;
      setSubmitting(false);
    }
  };

  const unpaidTotal = bills
    .filter((b) => b.status !== "verified")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pembayaran"
        description="Lihat rincian tagihan dan unggah bukti pembayaranmu."
      />

      <section className="mtas-portal-hero p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[var(--primary-hover)]">Total tagihan belum lunas</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-[var(--ink)] sm:text-3xl">
              {formatRp(unpaidTotal)}
            </p>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              {bills.length === 0
                ? "Belum ada tagihan lanjutan yang diterbitkan."
                : `${bills.filter((b) => b.status === "waiting_verification").length} tagihan menunggu verifikasi admin.`}
            </p>
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[var(--primary)] shadow-xs">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
      </section>

      {loading && (
        <div className="mtas-portal-card p-6 text-center text-sm text-[var(--muted)]">
          Memuat tagihan pembayaran...
        </div>
      )}

      {!loading && bills.length === 0 && (
        <div className="mtas-portal-card p-6 text-center">
          <Receipt className="mx-auto h-8 w-8 text-[var(--muted)]" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-[var(--ink)]">Belum ada tagihan</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Tagihan daftar ulang kampus dan keberangkatan akan tampil di sini setelah kamu dinyatakan diterima.
          </p>
        </div>
      )}

      {!loading && bills.length > 0 && (
        <div className="space-y-4">
          {bills.map((bill) => {
            const meta = statusMeta[bill.status] ?? statusMeta.unpaid;
            return (
              <section key={bill.id} className="mtas-portal-card space-y-4 p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[var(--ink)]">{bill.title}</h2>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {bill.billNumber}
                      {bill.universityName ? ` · ${bill.universityName}` : ""}
                      {bill.acceptedMajor ? ` (${bill.acceptedMajor})` : ""}
                    </p>
                  </div>
                  {bill.dueDate && (
                    <span className="text-xs font-medium text-[var(--muted)]">
                      Jatuh tempo: {new Date(bill.dueDate).toLocaleDateString("id-ID")}
                    </span>
                  )}
                </div>

                <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--primary-50)]/45 p-3.5 text-sm">
                  {bill.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-4">
                      <span className="text-[var(--muted)]">{item.label}</span>
                      <span className="font-medium tabular-nums text-[var(--ink)]">{formatRp(item.amount)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-[var(--line)] pt-2.5 font-semibold text-[var(--ink)]">
                    <span>Total tagihan</span>
                    <span className="text-base tabular-nums text-[var(--primary-hover)]">
                      {formatRp(bill.totalAmount)}
                    </span>
                  </div>
                </div>

                {bill.notes && (
                  <p className="rounded-xl bg-[var(--primary-50)] px-3.5 py-2.5 text-xs leading-5 text-[var(--muted)]">
                    {bill.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {bill.proofUrl ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(bill.proofUrl!, "_blank", "noopener,noreferrer")}
                    >
                      <ExternalLink className="h-4 w-4" />
                      Lihat bukti bayar
                    </Button>
                  ) : (
                    <span className="text-xs text-[var(--muted)]">Belum ada bukti pembayaran diunggah.</span>
                  )}

                  {bill.status !== "verified" && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedBill(bill);
                        setProofFile(null);
                      }}
                    >
                      <UploadCloud className="h-4 w-4" />
                      {bill.proofFileName ? "Unggah ulang bukti" : "Unggah bukti bayar"}
                    </Button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog
        open={selectedBill !== null}
        onClose={() => {
          if (submitting) return;
          setSelectedBill(null);
          setProofFile(null);
        }}
        title="Unggah bukti pembayaran"
        description={
          selectedBill
            ? `${selectedBill.billNumber} · Total ${formatRp(selectedBill.totalAmount)}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => {
                setSelectedBill(null);
                setProofFile(null);
              }}
            >
              Batal
            </Button>
            <Button disabled={!proofFile || submitting} isLoading={submitting} onClick={submitProof}>
              {submitting ? "Mengirim..." : "Kirim bukti bayar"}
            </Button>
          </>
        }
      >
        <FileUpload
          label="Bukti transfer / pembayaran"
          onChange={setProofFile}
          helperText="PDF, JPG, atau PNG. Maksimal 5MB."
        />
      </Dialog>
    </div>
  );
}
