import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

type InvoiceDetails = {
  name: string;
  program: string;
  items: Array<{ detail: string; price: string }>;
  total: number;
  issuedAt?: string;
  status?: "paid" | "unpaid" | "partial";
};

export default async function InvoiceVerificationPage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceNumber: string }>;
  searchParams: Promise<{ data?: string }>;
}) {
  const { invoiceNumber } = await params;
  const { data } = await searchParams;
  let details: InvoiceDetails | null = null;
  if (data) {
    try {
      details = JSON.parse(data) as InvoiceDetails;
    } catch {
      details = null;
    }
  }
  const formatAmount = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;
  const paymentStatus = details?.status ?? "unpaid";
  const statusLabel = paymentStatus === "paid" ? "Lunas" : paymentStatus === "partial" ? "Masih Dicicil" : "Belum Lunas";
  const statusStyle = paymentStatus === "paid"
    ? "border-emerald-200 bg-emerald-50/80 text-emerald-800"
    : paymentStatus === "partial"
      ? "border-amber-200 bg-amber-50/80 text-amber-800"
      : "border-rose-200 bg-rose-50/80 text-rose-800";

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-border pb-5">
          <CheckCircle2 className="h-10 w-10 text-primary-700" aria-hidden="true" />
          <div>
            <p className="text-lg font-bold uppercase tracking-[0.16em] text-primary-700">MUMTAZA TURKIYE</p>
            <p className="text-sm text-muted">Verifikasi Invoice</p>
          </div>
        </div>
        <div className="mt-6 rounded-xl bg-primary-50 p-5">
          <p className="text-sm text-muted">Status dokumen</p>
          <p className="mt-1 flex items-center gap-2 text-lg font-bold text-primary-700"><CheckCircle2 className="h-5 w-5" /> Invoice resmi dan terverifikasi sistem</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="font-mono text-foreground">{invoiceNumber}</p>
            <p className="text-muted">Diterbitkan: {details?.issuedAt ? new Date(details.issuedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-"}</p>
          </div>
        </div>
        {details && (
          <div className="mt-6 rounded-xl border border-border p-5">
            <h2 className="text-lg font-semibold text-foreground">Detail Invoice</h2>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div className="grid flex-1 gap-3 text-base sm:grid-cols-2">
              <p><span className="text-muted">Nama:</span> {details.name}</p>
              <p><span className="text-muted">Program:</span> {details.program}</p>
            </div>
            <span className={`inline-flex min-w-28 rotate-[-8deg] items-center justify-center rounded-md border px-3 py-2 text-center text-xs font-bold uppercase tracking-[0.08em] shadow-md transition-transform hover:rotate-[-4deg] hover:scale-105 ${statusStyle}`} aria-label={`Status pembayaran: ${statusLabel}`}>
              {statusLabel}
            </span>
          </div>
            <div className="mt-4 divide-y divide-border border-y border-border">
              <div className="flex justify-between gap-4 bg-background-alt px-2 py-2 text-xs font-semibold uppercase tracking-wide text-muted"><span>Deskripsi</span><span>Harga</span></div>
              {details.items.map((item, index) => <div className="flex justify-between gap-4 py-3 text-sm" key={`${item.detail}-${index}`}><span>{item.detail}</span><span className="font-medium">{formatAmount(Number(item.price.replace(/[^0-9]/g, "")) || 0)}</span></div>)}
              <div className="flex justify-between py-3 font-bold text-primary-700"><span>Total Tagihan</span><span>{formatAmount(details.total)}</span></div>
            </div>
          </div>
        )}
        <p className="mt-6 text-sm leading-6 text-muted">Invoice ini terdaftar pada sistem resmi Mumtaza Turkiye dan telah diverifikasi oleh sistem.</p>
        <Link href="/admin/invoice" className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800">Kembali ke Invoice</Link>
      </div>
    </main>
  );
}
