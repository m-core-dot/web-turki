"use client";

import { AdminTablePage } from "@/components/shared/admin-table-page";
import { StatusBadge } from "@/components/shared/status-badge";
import { mockPayments } from "@/lib/mock-data";

export default function InvoicePage() {
  return (
    <AdminTablePage
      title="Invoice"
      description="Kelola invoice dan tagihan peserta."
      data={mockPayments}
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
  );
}
