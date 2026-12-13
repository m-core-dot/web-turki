"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search, ShieldCheck } from "lucide-react";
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

  return (
    <section className="mtas-invoice-verify" aria-labelledby="invoice-verify-title">
      <div className="mtas-invoice-verify__glow mtas-invoice-verify__glow--one" />
      <div className="mtas-invoice-verify__glow mtas-invoice-verify__glow--two" />
      <div className="mtas-invoice-verify__panel">
        <div className="mtas-invoice-verify__brand">
          <Image src="/logo.png" alt="Mumtaza Turkiye" width={56} height={56} className="mtas-invoice-verify__logo" />
          <div>
            <p className="mtas-invoice-verify__eyebrow">Mumtaza Turkiye</p>
            <p className="mtas-invoice-verify__brand-subtitle">Invoice verification</p>
          </div>
        </div>
        <div className="mtas-invoice-verify__hero">
          <span className="mtas-invoice-verify__icon"><ShieldCheck aria-hidden="true" /></span>
          <p className="mtas-invoice-verify__kicker">Official document check</p>
          <h1 id="invoice-verify-title">Verifikasi <em>invoice</em></h1>
          <p className="mtas-invoice-verify__lead">Masukkan nomor invoice untuk memeriksa keaslian dan detail terbaru dari database resmi Mumtaza Turkiye.</p>
        </div>
        <form className="mtas-invoice-verify__form" onSubmit={submit}>
          <label htmlFor="invoice-number">Nomor invoice</label>
          <div className="mtas-invoice-verify__input-wrap">
            <Search aria-hidden="true" />
            <input id="invoice-number" value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value.toUpperCase())} placeholder="INV-202612-00001" autoComplete="off" />
          </div>
          {error && <p className="mtas-invoice-verify__error" role="alert">{error}</p>}
          <button className="btn" disabled={loading || !invoiceNumber.trim()} type="submit">
            <Search aria-hidden="true" />
            {loading ? "Memverifikasi..." : "Verifikasi invoice"}
          </button>
        </form>
        <p className="mtas-invoice-verify__hint">Nomor invoice tercantum pada dokumen atau PDF yang kamu terima.</p>
      </div>
    </section>
  );
}
