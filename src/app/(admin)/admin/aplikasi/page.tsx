"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { fetchApplications, updateApplicationStatus, type AdminApplication } from "./actions";

const statusConfig: Record<string, { label: string; variant: "default" | "info" | "warning" | "success" | "danger" }> = { submitted: { label: "Dikirim", variant: "info" }, under_review: { label: "Sedang direview", variant: "warning" }, sent_to_university: { label: "Diproses ke kampus", variant: "success" }, accepted: { label: "Diterima", variant: "success" }, rejected: { label: "Ditolak", variant: "danger" }, cancelled: { label: "Dibatalkan", variant: "default" } };

export default function AplikasiPage() {
  const [items, setItems] = useState<AdminApplication[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = async () => { const result = await fetchApplications(); if (result.ok) setItems(result.data); else setError(result.message); setLoading(false); };
  useEffect(() => { void load(); }, []);
  const statusBadge = (status: string) => { const config = statusConfig[status] ?? statusConfig.submitted; return <Badge variant={config.variant} dot>{config.label}</Badge>; };
  if (loading) return <p className="py-10 text-center text-sm text-muted">Memuat aplikasi...</p>;
  if (error) return <p className="rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</p>;
  return <AdminTablePage title="Aplikasi Universitas" description="Periksa aplikasi peserta dan teruskan ke kampus setelah verifikasi." action={<Button><Send className="h-4 w-4" />Export Aplikasi</Button>} data={loading ? [] : items} keyExtractor={(item) => item.id} filters={[{ key: "status", label: "Status", options: Object.entries(statusConfig).map(([value, config]) => ({ value, label: config.label })) }]} searchPlaceholder="Cari peserta, universitas, atau jurusan..." columns={[{ key: "applicationNumber", label: "ID Aplikasi", render: (item) => <span className="font-mono text-xs text-muted">{item.applicationNumber}</span> }, { key: "student", label: "Peserta", render: (item) => <span className="font-medium text-foreground">{item.student}</span> }, { key: "university", label: "Universitas", render: (item) => <span>{item.university}</span> }, { key: "majors", label: "Pilihan jurusan", render: (item) => <span className="text-muted">{item.majors || "-"}</span> }, { key: "submittedAt", label: "Tanggal", render: (item) => <span className="text-muted">{item.submittedAt}</span> }, { key: "status", label: "Status", render: (item) => statusBadge(item.status) }, { key: "actions", label: "", className: "w-12 text-right", render: (item) => <AdminActionMenu approveLabel="Kirim ke kampus" onConfirmAction={async () => { const result = await updateApplicationStatus(item.id, "sent_to_university"); if (result.error) throw new Error(result.error); await load(); }} /> }]} />;
}
