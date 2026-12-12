"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { mockPayments, type MockPayment } from "@/lib/mock-data";

type InvoiceItem = { detail: string; price: string };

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

export default function InvoicePage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [draft, setDraft] = useState<InvoiceDraft>(emptyDraft);
  const [invoices, setInvoices] = useState<MockPayment[]>(mockPayments);

  const total = draft.items.reduce((sum, item) => sum + parseAmount(item.price), 0);
  const draftInvoiceNumber = `INV-DRAFT-${String(invoices.length + 1).padStart(3, "0")}`;
  const verificationUrl = typeof window === "undefined"
    ? ""
    : `${window.location.origin}/invoice/verify/${encodeURIComponent(draftInvoiceNumber)}?data=${encodeURIComponent(JSON.stringify({ name: draft.name, program: draft.program, items: draft.items, total, status: "unpaid", issuedAt: new Date().toISOString() }))}`;

  useEffect(() => {
    if (!isPreviewOpen || !verificationUrl) return;
    QRCode.toDataURL(verificationUrl, { width: 180, margin: 1, color: { dark: "#037A74", light: "#FFFFFF" } })
      .then(setQrCodeUrl)
      .catch(() => setQrCodeUrl(""));
  }, [isPreviewOpen, verificationUrl]);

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
    if (isDraftValid) setIsPreviewOpen(true);
  };

  const createInvoice = () => {
    if (!isDraftValid) return;
    const invoice: MockPayment = {
      id: `PAY-${String(invoices.length + 1).padStart(3, "0")}`,
      student: draft.name.trim(),
      category: draft.program.trim(),
      amount: formatAmount(total),
      dueDate: "Belum ditentukan",
      status: "unpaid",
    };
    setInvoices((current) => [invoice, ...current]);
    setDraft(emptyDraft);
    setIsPreviewOpen(false);
    setIsDialogOpen(false);
  };

  const downloadInvoicePdf = () => {
    const preview = document.getElementById("invoice-preview");
    if (!preview) return;
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) return;
    printWindow.document.write(`<!doctype html><html><head><title>Invoice ${draft.name}</title><style>body{font-family:Arial,sans-serif;color:#0f172a;padding:32px}#invoice-preview{max-width:760px;margin:auto}button{display:none!important}.text-muted{color:#64748b}.text-primary-700{color:#037a74}.bg-primary-50{background:#effcf9}.bg-background-alt{background:#f8fafc}.border-border{border-color:#e2e8f0}.border{border-width:1px;border-style:solid}.border-b{border-bottom:1px solid #e2e8f0}.border-t{border-top:1px solid #e2e8f0}.border-t-2{border-top:2px solid #ccfbf1}.rounded-lg{border-radius:8px}.rounded-xl{border-radius:12px}.p-4{padding:16px}.p-6{padding:24px}.px-4{padding-left:16px;padding-right:16px}.py-3{padding-top:12px;padding-bottom:12px}.py-4{padding-top:16px;padding-bottom:16px}.pb-5{padding-bottom:20px}.mt-1{margin-top:4px}.mt-2{margin-top:8px}.mb-3{margin-bottom:12px}.space-y-6>*+*{margin-top:24px}.grid{display:grid}.grid-cols-\[1fr_auto\]{grid-template-columns:1fr auto}.invoice-line{display:flex;align-items:center;justify-content:space-between;gap:24px}.invoice-line span:last-child{white-space:nowrap}.items-start{align-items:flex-start}.items-center{align-items:center}.justify-between{justify-content:space-between}.flex{display:flex}.text-right{text-align:right}.text-xs{font-size:12px}.text-sm{font-size:14px}.text-lg{font-size:18px}.text-xl{font-size:20px}.text-2xl{font-size:24px}.font-bold{font-weight:700}.font-semibold{font-weight:600}.font-medium{font-weight:500}.uppercase{text-transform:uppercase}.tracking-wide{letter-spacing:.05em}.tracking-\[0\.2em\]{letter-spacing:.2em}@media print{body{padding:0}}</style></head><body>${preview.outerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <>
    <AdminTablePage
      title="Invoice"
      description="Kelola invoice dan tagihan peserta."
      action={
        <Button type="button" onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Buat Invoice
        </Button>
      }
      data={invoices}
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
          render: (item) => <span className="font-mono text-xs text-muted">INV-{item.id}</span>,
        },
        {
          key: "student",
          label: "Peserta",
          render: (item) => <span className="font-medium text-foreground">{item.student}</span>,
        },
        { key: "category", label: "Kategori", render: (item) => <span>{item.category}</span> },
        {
          key: "amount",
          label: "Total",
          render: (item) => <span className="font-medium tabular-nums text-foreground">{item.amount}</span>,
        },
        { key: "due", label: "Jatuh Tempo", render: (item) => <span className="text-muted">{item.dueDate}</span> },
        { key: "status", label: "Status", render: (item) => <StatusBadge status={item.status} /> },
        {
          key: "actions",
          label: "Aksi",
          className: "w-24 text-right",
          render: (item) => <AdminActionMenu readOnly detailLabel="Lihat" onDownload={() => window.print()} />,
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
              <input className="h-10 w-36 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={item.price} onChange={(event) => updateItem(index, "price", event.target.value)} placeholder="Harga" inputMode="numeric" />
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
      open={isPreviewOpen}
      onClose={() => setIsPreviewOpen(false)}
      title="Preview Invoice"
      description="Periksa invoice sebelum disimpan atau diunduh sebagai PDF."
      size="lg"
      footer={
        <>
          <Button variant="outline" type="button" onClick={downloadInvoicePdf}>
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          <Button type="button" onClick={createInvoice}>
            <Printer className="h-4 w-4" />
            Simpan Invoice
          </Button>
        </>
      }
    >
      <div id="invoice-preview" className="space-y-6 rounded-xl border border-border bg-white p-6 print:border-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-3">
              <Image src="/logo.png" alt="Mumtaza Turkiye" width={52} height={52} className="h-13 w-13 object-contain" />
              <p className="text-lg font-bold uppercase leading-tight tracking-[0.2em] text-primary-700">MUMTAZA<br />TURKIYE</p>
            </div>
            <p className="mt-2 max-w-sm text-[9px] leading-5 text-muted">Dsn. Bogo RT 26 RW 06, Ds. Ngumpakdalem, Kec. Dander,<br />Kabupaten Bojonegoro, Jawa Timur 62171</p>
            <p className="mt-1 text-[9px] text-muted">WhatsApp: 081133333411 · www.turki.mumtazacenter.com</p>
          </div>
          <div className="text-right text-sm text-muted">
            <h3 className="text-2xl font-bold text-foreground">Invoice</h3>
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
            <div className="invoice-line bg-background-alt px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted"><span>Deskripsi</span><span>Harga</span></div>
                        {draft.items.map((item, index) => <div className="invoice-line border-t border-border px-4 py-3 text-sm" key={`${item.detail}-${index}`}><span className="min-w-0 text-foreground">{item.detail}</span><span className="font-medium tabular-nums text-foreground">{formatAmount(parseAmount(item.price))}</span></div>)}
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
