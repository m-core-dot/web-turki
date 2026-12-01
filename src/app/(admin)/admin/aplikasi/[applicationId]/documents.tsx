import { FileText, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ParticipantDocument } from "@/app/(admin)/admin/registrasi/[registrationId]/actions";

const labels: Record<ParticipantDocument["status"], string> = { approved: "Disetujui", pending_review: "Menunggu review", revision: "Perlu revisi", rejected: "Ditolak", not_uploaded: "Belum diunggah" };
const variants: Record<ParticipantDocument["status"], "default" | "info" | "warning" | "success" | "danger"> = { approved: "success", pending_review: "warning", revision: "info", rejected: "danger", not_uploaded: "default" };
const documentTypes = ["Foto", "Paspor", "KTP", "Ijazah", "Transkrip Ijazah", "Transkrip Nilai Semester 1-6 (kelas 10-12)"];

function matchesDocumentType(value: string, expected: string) {
  if (value === expected) return true;
  return expected === "Transkrip Nilai Semester 1-6 (kelas 10-12)" && ["Transkrip Nilai Semester 1-6", "Transkrip Nilai"].includes(value);
}

export function ApplicationDocuments({ documents }: { documents: ParticipantDocument[] }) {
  const visibleDocuments = documentTypes.map((type) => documents.find((document) => matchesDocumentType(document.document_type, type)) ?? { id: `missing-${type}`, registration_number: "", document_type: type, file_name: null, drive_file_id: null, drive_url: null, status: "not_uploaded" as const, revision_number: 0, revision_note: null });
  return <Card className="overflow-hidden"><div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-medium uppercase tracking-wide text-muted">Kelengkapan berkas</p><h2 className="mt-1 font-semibold text-foreground">Dokumen peserta</h2></div><span className="text-xs text-muted">{visibleDocuments.filter((item) => item.file_name).length}/{visibleDocuments.length} berkas</span></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{visibleDocuments.length === 0 ? <p className="text-sm text-muted sm:col-span-2">Belum ada dokumen peserta.</p> : visibleDocuments.map((document) => <div key={document.id} className="flex min-w-0 items-start gap-3 rounded-lg border border-border bg-background-alt/40 p-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface"><FileText className="h-4 w-4 text-muted" /></div><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium text-foreground">{document.document_type}</p><p className="mt-1 truncate text-xs text-muted">{document.file_name ?? "Belum diunggah"}</p><div className="mt-2 flex flex-wrap items-center gap-2"><Badge variant={variants[document.status]} dot>{labels[document.status]}</Badge>{document.drive_url && <a href={document.drive_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:underline">Lihat <ExternalLink className="h-3 w-3" /></a>}</div></div></div>)}</div></Card>;
}
