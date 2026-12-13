"use client";

import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { useEffect, useState } from "react";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { fetchInvoices, fetchInvoiceDetails, createInvoice as saveInvoice, type AdminInvoice } from "./actions";

type InvoiceItem = { detail: string; price: string };
type InvoiceStatus = "unpaid" | "waiting_verification" | "verified" | "partial" | "cancelled";

const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  unpaid: "Belum Bayar",
  waiting_verification: "Menunggu Verifikasi",
  verified: "Terverifikasi",
  partial: "Sebagian",
  cancelled: "Dibatalkan",
};

const invoiceStatusClasses: Record<InvoiceStatus, string> = {
  unpaid: "border-rose-200 bg-rose-50 text-rose-800",
  waiting_verification: "border-amber-200 bg-amber-50 text-amber-800",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-800",
  partial: "border-amber-200 bg-amber-50 text-amber-800",
  cancelled: "border-slate-200 bg-slate-100 text-slate-700",
};

type InvoiceDraft = {
  name: string;
  program: string;
  items: InvoiceItem[];
};

const emptyDraft: InvoiceDraft = {
  name: "",
  program: "",
  items: [{ detail: "", price: "" }],
};

const parseAmount = (value: string) => Number(value.replace(/[^0-9]/g, "")) || 0;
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

export default function InvoicePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isPdfDownloadPending, setIsPdfDownloadPending] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [issuedAt, setIssuedAt] = useState<string | null>(null);
  const [previewInvoiceNumber, setPreviewInvoiceNumber] = useState<string | null>(null);
  const [draft, setDraft] = useState<InvoiceDraft>(emptyDraft);
  const [previewStatus, setPreviewStatus] = useState<InvoiceStatus>("unpaid");
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const total = draft.items.reduce((sum, item) => sum + parseAmount(item.price), 0);
  const draftInvoiceNumber = previewInvoiceNumber ?? `INV-DRAFT-${String(invoices.length + 1).padStart(3, "0")}`;

  useEffect(() => {
    const load = async () => {
      try {
        const result = await fetchInvoices();
        if (result.ok) setInvoices(result.data);
        else setLoadError(result.message);
      } catch {
        setLoadError("Data invoice tidak dapat dimuat.");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);
  const verificationUrl = typeof window === "undefined" || !issuedAt || draftInvoiceNumber.includes("DRAFT")
    ? ""
    : `${window.location.origin}/invoice/verify/${encodeURIComponent(draftInvoiceNumber)}`;

  useEffect(() => {
    if ((!isPreviewOpen && !isPdfDownloadPending) || !verificationUrl) return;
    QRCode.toDataURL(verificationUrl, { width: 180, margin: 1, color: { dark: "#037A74", light: "#FFFFFF" } })
      .then(setQrCodeUrl)
      .catch(() => setQrCodeUrl(""));
  }, [isPreviewOpen, isPdfDownloadPending, verificationUrl]);

  const updateItem = (index: number, field: keyof InvoiceItem, value: string) => {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
    }));
  };

  const isDraftValid = Boolean(
    draft.name.trim() &&
    draft.program.trim() &&
    draft.items.every((item) => item.detail.trim() && parseAmount(item.price) > 0)
  );

  const previewInvoice = () => {
    if (!isDraftValid) return;
    setPreviewInvoiceNumber(draftInvoiceNumber);
    setPreviewStatus("unpaid");
    setIssuedAt(new Date().toISOString());
    setIsPreviewOpen(true);
  };

  const viewInvoice = async (item: AdminInvoice) => {
    const result = await fetchInvoiceDetails(item.id);
    if (!result.ok) {
      setLoadError(result.message);
      return;
    }
    setDraft({
      name: result.data.participant_name,
      program: result.data.program,
      items: result.data.items,
    });
    setPreviewInvoiceNumber(result.data.invoice_number);
    setPreviewStatus(result.data.status as InvoiceStatus);
    setIssuedAt(new Date().toISOString());
    setIsPreviewOpen(true);
  };

  const createInvoice = async () => {
    if (!isDraftValid) return;
    const result = await saveInvoice({ name: draft.name, program: draft.program, items: draft.items.map((item) => ({ detail: item.detail, price: parseAmount(item.price) })) });
    if (!result.ok) {
      setLoadError(result.message);
      return;
    }
    const refreshed = await fetchInvoices();
    if (refreshed.ok) setInvoices(refreshed.data);
    setDraft(emptyDraft);
    setIssuedAt(null);
    setPreviewInvoiceNumber(null);
    setIsPreviewOpen(false);
    setIsDialogOpen(false);
  };

  const downloadInvoicePdf = async () => {
    const preview = document.getElementById("invoice-preview");
    if (!preview) return;
    await document.fonts.ready;
    const capture = preview.cloneNode(true) as HTMLElement;
    capture.removeAttribute("id");
    Object.assign(capture.style, {
      position: "absolute",
      left: "-10000px",
      top: "0",
      width: `${preview.scrollWidth}px`,
      maxWidth: "none",
      maxHeight: "none",
      height: "auto",
      overflow: "visible",
      transform: "none",
    });
    document.body.appendChild(capture);
    try {
      inlineComputedStyles(capture);
      const logo = capture.querySelector<HTMLImageElement>('img[alt="Mumtaza Turkiye"]');
      if (logo) {
        const response = await fetch("/logo.png");
        const logoBlob = await response.blob();
        const logoDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(logoBlob);
        });
        logo.src = logoDataUrl;
        Object.assign(logo.style, {
          display: "block",
          width: "52px",
          height: "52px",
          flex: "0 0 52px",
          objectFit: "contain",
        });
      }
      await Promise.all(Array.from(capture.querySelectorAll("img")).map(async (image) => {
        image.loading = "eager";
        if (!image.complete) await new Promise<void>((resolve) => {
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        });
        if (image.decode) await image.decode().catch(() => undefined);
      }));
      const canvas = await html2canvas(capture, { scale: 3, backgroundColor: "#ffffff", useCORS: true, imageTimeout: 15000, logging: false, foreignObjectRendering: false });
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const imageWidth = pageWidth - margin * 2;
      const imageHeight = (canvas.height * imageWidth) / canvas.width;
      let remainingHeight = imageHeight;
      let offset = 0;
      const imageData = canvas.toDataURL("image/png");
      pdf.addImage(imageData, "PNG", margin, margin, imageWidth, imageHeight);
      remainingHeight -= pageHeight - margin * 2;
      while (remainingHeight > 0) {
        offset += pageHeight - margin * 2;
        pdf.addPage();
        pdf.addImage(imageData, "PNG", margin, margin - offset, imageWidth, imageHeight);
        remainingHeight -= pageHeight - margin * 2;
      }
      pdf.save(`${draftInvoiceNumber} - ${draft.name}`.replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf");
    } finally {
      capture.remove();
      setIsPdfDownloadPending(false);
    }
  };

  useEffect(() => {
    if (!isPdfDownloadPending || !qrCodeUrl) return;
    const timer = window.setTimeout(() => void downloadInvoicePdf(), 0);
    return () => window.clearTimeout(timer);
  }, [isPdfDownloadPending, qrCodeUrl]);

  return (
    <>
    <AdminTablePage
      title="Invoice"
      description={loadError || "Kelola invoice dan tagihan peserta."}
      action={
        <Button type="button" onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Buat Invoice
        </Button>
      }
      data={loading ? [] : invoices}
      keyExtractor={(item) => item.id}
      searchPlaceholder="Cari peserta atau nomor invoice..."
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "unpaid", label: "Belum Bayar" },
            { value: "waiting_verification", label: "Menunggu Verifikasi" },
            { value: "verified", label: "Terverifikasi" },
            { value: "partial", label: "Sebagian" },
          ],
        },
      ]}
      columns={[
        {
          key: "id",
          label: "No. Invoice",
          render: (item) => <span className="font-mono text-xs text-muted">{item.invoiceNumber}</span>,
        },
        {
          key: "student",
          label: "Peserta",
          render: (item) => <span className="font-medium text-foreground">{item.student}</span>,
        },
        { key: "category", label: "Kategori", render: (item) => <span>{item.program}</span> },
        {
          key: "amount",
          label: "Total",
          render: (item) => <span className="font-medium tabular-nums text-foreground">{item.amount}</span>,
        },
        { key: "status", label: "Status", render: (item) => <StatusBadge status={item.status} /> },
        {
          key: "actions",
          label: "Aksi",
          className: "w-24 text-right",
          render: (item) => <AdminActionMenu readOnly detailLabel="Lihat" onView={() => void viewInvoice(item)} onDownload={async () => {
            await viewInvoice(item);
            setIssuedAt(new Date().toISOString());
            setIsPdfDownloadPending(true);
          }} />,
        },
      ]}
    />
    <Dialog
      open={isDialogOpen}
      onClose={() => setIsDialogOpen(false)}
      title="Buat Invoice"
      description="Lengkapi data tagihan peserta."
      size="lg"
      footer={
        <>
          <Button variant="outline" type="button" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                    <Button type="button" onClick={previewInvoice} disabled={!isDraftValid}>Preview Invoice</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium text-foreground">
            Nama
            <input className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nama peserta" />
          </label>
          <label className="space-y-1.5 text-sm font-medium text-foreground">
            Program
            <input className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={draft.program} onChange={(event) => setDraft({ ...draft, program: event.target.value })} placeholder="Contoh: Pendampingan Universitas" />
          </label>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Detail dan harga</h3>
            <Button variant="outline" size="sm" type="button" onClick={() => setDraft({ ...draft, items: [...draft.items, { detail: "", price: "" }] })}><Plus className="h-3.5 w-3.5" />Tambah detail</Button>
          </div>
          {draft.items.map((item, index) => (
            <div className="flex gap-2" key={index}>
              <input className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={item.detail} onChange={(event) => updateItem(index, "detail", event.target.value)} placeholder="Detail tagihan" />
              <input className="h-10 w-36 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={item.price ? formatAmount(parseAmount(item.price)) : ""} onChange={(event) => updateItem(index, "price", event.target.value.replace(/\D/g, ""))} placeholder="Rp 1.000" inputMode="numeric" pattern="[0-9]*" />
              {draft.items.length > 1 && <Button variant="ghost" size="icon" type="button" aria-label="Hapus detail" onClick={() => setDraft({ ...draft, items: draft.items.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 className="h-4 w-4 text-danger-600" /></Button>}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between rounded-xl bg-primary-50 px-4 py-3">
          <span className="text-sm font-medium text-muted">Total Tagihan</span>
          <span className="text-lg font-bold text-primary-700">{formatAmount(total)}</span>
        </div>
      </div>
    </Dialog>
    <Dialog
      open={isPreviewOpen || isPdfDownloadPending}
      onClose={() => setIsPreviewOpen(false)}
      hidden={isPdfDownloadPending}
      title="Preview Invoice"
      description="Periksa invoice sebelum disimpan atau diunduh sebagai PDF."
      size="lg"
      footer={
        <>
          <Button variant="outline" type="button" onClick={downloadInvoicePdf}>
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          {(!previewInvoiceNumber || previewInvoiceNumber.includes("DRAFT")) && (
                <Button type="button" onClick={createInvoice}>
                  <Printer className="h-4 w-4" />
                  Simpan Invoice
                </Button>
              )}
        </>
      }
    >
      <div id="invoice-preview" className="space-y-6 rounded-xl border border-border bg-white p-6 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-border pb-5">
          <div>
             <div className="flex h-13 items-center gap-3">
              <img src="/logo.png" alt="Mumtaza Turkiye" width="52" height="52" className="h-13 w-13 shrink-0 object-contain" />
              <p className="m-0 flex h-full translate-y-[-3px] items-center text-lg font-bold uppercase leading-tight tracking-[0.2em] text-primary-700">MUMTAZA<br />TURKIYE</p>
            </div>
            <p className="mt-2 max-w-sm text-[9px] leading-5 text-muted">Dsn. Bogo RT 26 RW 06, Ds. Ngumpakdalem, Kec. Dander,<br />Kabupaten Bojonegoro, Jawa Timur 62171</p>
            <p className="mt-1 text-[9px] text-muted">WhatsApp: 081133333411 · www.turki.mumtazacenter.com</p>
          </div>
          <div className="text-right text-sm text-muted">
            <h3 className="text-2xl font-bold text-foreground">Invoice</h3>
                      <span data-invoice-status-badge className={`mt-2 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${invoiceStatusClasses[previewStatus]}`}>{invoiceStatusLabels[previewStatus]}</span>
            <p className="mt-1 font-mono text-foreground">{draftInvoiceNumber}</p>
            <p className="mt-1">{new Date().toLocaleDateString("id-ID")}</p>
          </div>
        </div>
        <div className="grid gap-4 rounded-lg bg-background-alt p-4 sm:grid-cols-2">
          <div><p className="text-xs uppercase tracking-wide text-muted">Nama</p><p className="mt-1 font-semibold text-foreground">{draft.name}</p></div>
          <div><p className="text-xs uppercase tracking-wide text-muted">Program</p><p className="mt-1 font-semibold text-foreground">{draft.program}</p></div>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">Detail Tagihan</h4>
          <div className="overflow-hidden rounded-lg border border-border">
            <div className="grid grid-cols-[minmax(0,1fr)_144px] items-center gap-6 bg-background-alt px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted"><span>Deskripsi</span><span className="text-right">Harga</span></div>
                                    {draft.items.map((item, index) => <div className="grid grid-cols-[minmax(0,1fr)_144px] items-center gap-6 border-t border-border px-4 py-3 text-sm" key={`${item.detail}-${index}`}><span className="min-w-0 text-foreground">{item.detail}</span><span className="text-right font-medium tabular-nums text-foreground">{formatAmount(parseAmount(item.price))}</span></div>)}
            <div className="flex items-center justify-between border-t-2 border-primary-100 bg-primary-50 px-4 py-4"><span className="font-semibold text-foreground">Total Tagihan</span><span className="text-xl font-bold text-primary-700">{formatAmount(total)}</span></div>
          </div>
        </div>
        <div className="space-y-4 border-t border-border pt-5 text-sm text-muted">
          <div className="flex items-center justify-between gap-4 rounded-lg bg-background-alt p-4">
            <div>
              <p className="font-semibold text-foreground">Informasi Pembayaran</p>
              <p className="mt-2">Bank Syariah Indonesia (BSI)</p>
              <p>Yayasan Mumtaza Bakti Mulya</p>
              <p>No. Rek: <span className="font-semibold text-foreground">7125563397</span></p>
            </div>
            <div className="shrink-0 text-center">
              {qrCodeUrl ? <img src={qrCodeUrl} alt="QR verifikasi invoice" className="h-24 w-24 rounded bg-white p-1" /> : <div className="h-24 w-24 rounded bg-white" />}
              <p className="mt-1 text-[10px] leading-4 text-muted">Scan untuk verifikasi</p>
            </div>
          </div>
          <p>Dokumen ini dibuat secara otomatis oleh sistem resmi <strong className="font-semibold text-foreground">Mumtaza Turki</strong> dan dinyatakan sah tanpa tanda tangan.</p>
        </div>
      </div>
    </Dialog>
    </>
  );
}
