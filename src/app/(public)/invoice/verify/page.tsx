"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Search } from "lucide-react";
import { verifyInvoiceNumber } from "./actions";

export default function InvoiceVerifyLandingPage() {
  const router = useRouter();
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    const result = await verifyInvoiceNumber(invoiceNumber);
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(`/invoice/verify/${encodeURIComponent(result.invoiceNumber)}`);
  };

  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10"><div className="w-full max-w-lg rounded-2xl border border-border bg-white p-8 shadow-card"><div className="text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-primary-700" /><h1 className="mt-4 text-2xl font-bold text-foreground">Verifikasi Invoice</h1><p className="mt-2 text-sm leading-6 text-muted">Masukkan nomor invoice untuk memastikan invoice terdaftar dan datanya sesuai dengan database resmi Mumtaza Turkiye.</p></div><form className="mt-7 space-y-4" onSubmit={submit}><label className="block text-sm font-medium text-foreground">Nomor invoice<input className="mt-1.5 h-11 w-full rounded-lg border border-border bg-white px-3 font-mono text-sm uppercase outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value.toUpperCase())} placeholder="Contoh: INV-202612-00001" autoComplete="off" /></label>{error && <p className="rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700" role="alert">{error}</p>}<button className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-50" disabled={loading || !invoiceNumber.trim()} type="submit"><Search className="h-4 w-4" />{loading ? "Memverifikasi..." : "Verifikasi Invoice"}</button></form><p className="mt-6 text-center text-xs leading-5 text-muted">Nomor invoice dapat ditemukan pada invoice atau PDF yang kamu terima.</p></div></main>;
}
