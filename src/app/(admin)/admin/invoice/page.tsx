"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
  const [draft, setDraft] = useState<InvoiceDraft>(emptyDraft);
  const [invoices, setInvoices] = useState<MockPayment[]>(mockPayments);

  const total = draft.items.reduce((sum, item) => sum + parseAmount(item.price), 0);

  const updateItem = (index: number, field: keyof InvoiceItem, value: string) => {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
    }));
  };

  const createInvoice = () => {
    if (!draft.name.trim() || !draft.program.trim() || draft.items.some((item) => !item.detail.trim() || parseAmount(item.price) <= 0)) return;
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
    setIsDialogOpen(false);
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
          <Button type="button" onClick={createInvoice}>Simpan Invoice</Button>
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
    </>
  );
}
