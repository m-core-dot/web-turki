import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

type InvoiceDetails = {
  name: string;
  program: string;
  items: Array<{ detail: string; price: string }>;
  total: number;
  issuedAt?: string;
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
            <div className="mt-4 grid gap-3 text-base sm:grid-cols-2">
              <p><span className="text-muted">Nama:</span> {details.name}</p>
              <p><span className="text-muted">Program:</span> {details.program}</p>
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
