"use client";

import { Badge } from "@/components/ui/badge";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import type { NotificationLog } from "./actions";
import { TestWhatsAppButton } from "./test-whatsapp";

export function NotificationTable({ data, error }: { data: NotificationLog[]; error?: string }) {
  return <AdminTablePage title="Notifikasi" description={error || "Pantau riwayat pengiriman notifikasi peserta."} action={<TestWhatsAppButton />} data={data} keyExtractor={(item) => item.id} filters={[{ key: "status", label: "Status", options: [{ value: "sent", label: "Terkirim" }, { value: "failed", label: "Gagal" }] }, { key: "channel", label: "Kanal", options: [{ value: "WhatsApp", label: "WhatsApp" }] }]} searchPlaceholder="Cari penerima atau template..." columns={[
    { key: "id", label: "ID", render: (item) => <span className="font-mono text-xs text-muted">{item.id}</span> },
    { key: "recipient", label: "Penerima", render: (item) => <span className="font-medium text-foreground">{item.recipient}</span> },
    { key: "template", label: "Template", render: (item) => <span>{item.template}</span> },
    { key: "channel", label: "Kanal", render: (item) => <span>{item.channel}</span> },
    { key: "sent", label: "Dikirim", render: (item) => <span className="text-muted">{item.sentAt}</span> },
    { key: "status", label: "Status", render: (item) => <Badge variant={item.status === "sent" ? "success" : "danger"} dot>{item.status === "sent" ? "Terkirim" : "Gagal"}</Badge> },
  ]} />;
}
