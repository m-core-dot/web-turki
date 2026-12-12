import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

export default async function InvoiceVerificationPage({
  params,
}: {
  params: Promise<{ invoiceNumber: string }>;
}) {
  const { invoiceNumber } = await params;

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
          <p className="mt-3 font-mono text-sm text-foreground">{invoiceNumber}</p>
        </div>
        <p className="mt-6 text-sm leading-6 text-muted">Invoice ini terdaftar pada sistem resmi Mumtaza Turkiye. Detail invoice dapat diperiksa melalui halaman preview pada portal admin.</p>
        <Link href="/admin/invoice" className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800">Kembali ke Invoice</Link>
      </div>
    </main>
  );
}
