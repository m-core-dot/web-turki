"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

type InvoiceItem = { detail: string; price: number };

type DownloadInvoiceButtonProps = {
  invoiceNumber: string;
  participantName: string;
  program: string;
  issuedAt: string;
  totalAmount: number;
  statusLabel: string;
  statusClass: string;
  items: InvoiceItem[];
};

const formatAmount = (value: number) => `Rp ${value.toLocaleString("id-ID")}`;

function inlineComputedStyles(root: HTMLElement) {
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
  for (const element of elements) {
    const computed = window.getComputedStyle(element);
    for (const property of Array.from(computed)) {
      const value = computed.getPropertyValue(property);
      if (/\b(?:lab|oklch|color-mix)\(/i.test(value)) continue;
      element.style.setProperty(property, value, computed.getPropertyPriority(property));
    }
    element.removeAttribute("class");
  }
  const badge = root.querySelector<HTMLElement>("[data-invoice-status-badge]");
  if (badge) {
    const label = badge.textContent?.trim();
    const colors = label === "Terverifikasi"
      ? ["#d1fae5", "#065f46", "#a7f3d0"]
      : label === "Menunggu Verifikasi" || label === "Sebagian"
        ? ["#fef3c7", "#92400e", "#fcd34d"]
        : label === "Dibatalkan"
          ? ["#f1f5f9", "#475569", "#cbd5e1"]
          : ["#ffe4e6", "#9f1239", "#fecdd3"];
    badge.style.backgroundColor = colors[0];
    badge.style.color = colors[1];
    badge.style.borderColor = colors[2];
  }
}

export function DownloadInvoiceButton({
  invoiceNumber,
  participantName,
  program,
  issuedAt,
  totalAmount,
  statusLabel,
  statusClass,
  items,
}: DownloadInvoiceButtonProps) {
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const download = async () => {
    const invoice = document.getElementById("public-invoice-document");
    if (!invoice || loading) return;
    setLoading(true);

    const capture = invoice.cloneNode(true) as HTMLElement;
    capture.removeAttribute("id");
    Object.assign(capture.style, {
      position: "absolute",
      left: "-10000px",
      top: "0",
      width: "720px",
      background: "#ffffff",
      color: "#12292a",
      padding: "36px",
    });
    document.body.appendChild(capture);

    try {
      inlineComputedStyles(capture);
      await document.fonts.ready;
      const verificationUrl = `${window.location.origin}/invoice/verify/${encodeURIComponent(invoiceNumber)}`;
      const qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, { width: 180, margin: 1, color: { dark: "#037A74", light: "#FFFFFF" } });
            const qrCode = document.createElement("img");
            qrCode.src = qrCodeDataUrl;
            qrCode.alt = "QR verifikasi invoice";
            qrCode.className = "h-24 w-24 rounded bg-white p-1";
            const qrPlaceholder = capture.querySelector<HTMLElement>('[aria-label="QR verifikasi invoice"]');
            qrPlaceholder?.replaceWith(qrCode);
      const logo = capture.querySelector<HTMLImageElement>('img[alt="Mumtaza Turkiye"]');
      if (logo) {
        const response = await fetch("/logo.png");
        const blob = await response.blob();
        logo.src = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      }
      await Promise.all(Array.from(capture.querySelectorAll("img")).map(async (image) => {
        image.loading = "eager";
        if (!image.complete) await new Promise<void>((resolve) => image.addEventListener("load", () => resolve(), { once: true }));
      }));
      const canvas = await html2canvas(capture, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, foreignObjectRendering: false });
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const imageWidth = pageWidth - margin * 2;
      const imageHeight = (canvas.height * imageWidth) / canvas.width;
      const imageData = canvas.toDataURL("image/png");
      let remainingHeight = imageHeight;
      let offset = 0;
      pdf.addImage(imageData, "PNG", margin, margin, imageWidth, imageHeight);
      remainingHeight -= pageHeight - margin * 2;
      while (remainingHeight > 0) {
        offset += pageHeight - margin * 2;
        pdf.addPage();
        pdf.addImage(imageData, "PNG", margin, margin - offset, imageWidth, imageHeight);
        remainingHeight -= pageHeight - margin * 2;
      }
      pdf.save(`${invoiceNumber} - ${participantName}`.replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf");
    } finally {
      capture.remove();
      setLoading(false);
    }
  };

  if (!mounted) return null;

  return (
    <>
      <button type="button" onClick={() => void download()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-800 disabled:pointer-events-none disabled:opacity-60">
        <Download className="h-4 w-4" />
        {loading ? "Menyiapkan PDF..." : "Download Invoice"}
      </button>
      <div id="public-invoice-document" aria-hidden="true" className="pointer-events-none fixed left-[-10000px] top-0 w-[720px] bg-white p-6 text-[#12292a]">
        <div className="flex items-start justify-between border-b border-[#d9e4e3] pb-5">
          <div><div className="flex h-[52px] items-center gap-3"><img src="/logo.png" alt="Mumtaza Turkiye" className="h-[52px] w-[52px] shrink-0 object-contain" /><p className="m-0 flex h-full translate-y-[-3px] items-center text-lg font-bold uppercase leading-tight tracking-[0.2em] text-[#037a74]">MUMTAZA<br />TURKIYE</p></div><p className="mt-2 text-[9px] leading-5 text-[#5f7778]">Dsn. Bogo RT 26 RW 06, Ds. Ngumpakdalem, Kec. Dander,<br />Kabupaten Bojonegoro, Jawa Timur 62171</p><p className="mt-1 text-[9px] text-[#5f7778]">WhatsApp: 081133333411 · www.turki.mumtazacenter.com</p></div>
          <div className="text-right text-sm text-[#5f7778]"><h3 className="text-2xl font-bold text-[#12292a]">Invoice</h3><span data-invoice-status-badge className={`mt-2 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${statusClass}`}>{statusLabel}</span><p className="mt-1 font-mono text-[#12292a]">{invoiceNumber}</p><p className="mt-1">{new Date(issuedAt).toLocaleDateString("id-ID")}</p></div>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-4 rounded-lg bg-[#f5f8f8] p-4"><div><p className="text-xs uppercase tracking-wide text-[#5f7778]">Nama</p><p className="mt-1 font-semibold">{participantName}</p></div><div><p className="text-xs uppercase tracking-wide text-[#5f7778]">Program</p><p className="mt-1 font-semibold">{program}</p></div></div>
        <div className="mt-7"><h4 className="mb-3 text-sm font-semibold">Detail Tagihan</h4><div className="overflow-hidden rounded-lg border border-[#d9e4e3]"><div className="grid grid-cols-[minmax(0,1fr)_144px] gap-6 bg-[#f5f8f8] px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#5f7778]"><span>Deskripsi</span><span className="text-right">Harga</span></div>{items.map((item, index) => <div className="grid grid-cols-[minmax(0,1fr)_144px] gap-6 border-t border-[#d9e4e3] px-4 py-3 text-sm" key={`${item.detail}-${index}`}><span>{item.detail}</span><span className="text-right font-medium">{formatAmount(item.price)}</span></div>)}<div className="flex items-center justify-between border-t-2 border-[#b9e9e3] bg-[#eefaf8] px-4 py-4"><span className="font-semibold">Total Tagihan</span><span className="text-xl font-bold text-[#037a74]">{formatAmount(totalAmount)}</span></div></div></div>
        <div className="mt-6 space-y-4 border-t border-[#d9e4e3] pt-5 text-sm text-[#5f7778]"><div className="flex items-center justify-between gap-4 rounded-lg bg-[#f5f8f8] p-4"><div><p className="font-semibold text-[#12292a]">Informasi Pembayaran</p><p className="mt-2">Bank Syariah Indonesia (BSI)</p><p>Yayasan Mumtaza Bakti Mulya</p><p>No. Rek: <span className="font-semibold text-[#12292a]">7125563397</span></p></div><div className="shrink-0 text-center"><div aria-label="QR verifikasi invoice" className="h-24 w-24 rounded bg-white p-1" /><p className="mt-1 text-[10px] leading-4">Scan untuk verifikasi</p></div></div><p>Dokumen ini dibuat secara otomatis oleh sistem resmi <strong className="font-semibold text-[#12292a]">Mumtaza Turki</strong> dan dinyatakan sah tanpa tanda tangan.</p></div>
      </div>
    </>
  );
}
