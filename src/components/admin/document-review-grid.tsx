"use client";

import { useState } from "react";
import { Check, CheckCircle2, ExternalLink, Eye, FileText, UploadCloud, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { getRegistrationProofUrl, reviewParticipantDocument, uploadParticipantDocument, type ParticipantDocument } from "@/app/(admin)/admin/registrasi/[registrationId]/actions";

type DocumentStatus = ParticipantDocument["status"];
type DocumentItem = { name: string; description: string; status: DocumentStatus; file: string | null; fileUrl: string | null; revisionUploaded: boolean; id: string | null; revisionNumber: number };

const definitions = [
  ["Foto", "Pas foto formal terbaru"], ["Paspor", "Paspor dengan masa berlaku minimal 1 tahun"], ["KTP", "Kartu Tanda Penduduk"], ["Ijazah", "Ijazah pendidikan terakhir"], ["Transkrip Ijazah", "Transkrip nilai ijazah pendidikan terakhir"], ["Transkrip Nilai Semester 1-6 (kelas 10-12)", "Transkrip nilai semester 1 sampai 6 kelas 10 sampai 12"],
] as const;

function matchesDocumentType(value: string, expected: string) {
  if (value === expected) return true;
  return expected === "Transkrip Nilai Semester 1-6 (kelas 10-12)" && ["Transkrip Nilai Semester 1-6", "Transkrip Nilai"].includes(value);
}
const labels: Record<DocumentStatus, string> = { approved: "Disetujui", pending_review: "Menunggu review", revision: "Perlu revisi", rejected: "Ditolak", not_uploaded: "Belum diunggah" };

function isPdf(fileName?: string | null) {
  return fileName?.toLowerCase().endsWith(".pdf") ?? false;
}

function getDisplayStatus(document: DocumentItem) {
  if (document.status === "not_uploaded" && document.file) return "Menunggu review";
  return labels[document.status] ?? "Belum diunggah";
}

export function DocumentReviewGrid({ registrationNumber, documents: storedDocuments = [] }: { registrationNumber: string; documents?: ParticipantDocument[] }) {
  const [documents, setDocuments] = useState<DocumentItem[]>(() => definitions.map(([name, description]) => { const stored = storedDocuments.find((item) => matchesDocumentType(item.document_type, name)); return { name, description, status: stored?.status === "not_uploaded" && stored.file_name ? "pending_review" : stored?.status ?? "not_uploaded", file: stored?.file_name ?? null, fileUrl: stored?.drive_url ?? null, revisionUploaded: false, id: stored?.id ?? null, revisionNumber: stored?.revision_number ?? 0 }; }));
  const [revisionDocument, setRevisionDocument] = useState<DocumentItem | null>(null); const [revisionNote, setRevisionNote] = useState(""); const [uploadDocument, setUploadDocument] = useState<DocumentItem | null>(null); const [uploadFile, setUploadFile] = useState<File | null>(null); const [previewDocument, setPreviewDocument] = useState<DocumentItem | null>(null); const [previewLoading, setPreviewLoading] = useState(false);
  const updateStatus = async (document: DocumentItem, status: "approved" | "rejected") => { if (document.id) { const result = await reviewParticipantDocument(document.id, status); if (!result.ok) return toast({ title: "Gagal memperbarui status", description: result.message, variant: "danger" }); } setDocuments((current) => current.map((item) => item.name === document.name ? { ...item, status } : item)); toast({ title: `${document.name}: ${labels[status]}`, description: "Status dokumen diperbarui.", variant: status === "approved" ? "success" : "warning" }); };
  const requestRevision = async () => { if (!revisionDocument || !revisionNote.trim()) return; if (revisionDocument.id) { const result = await reviewParticipantDocument(revisionDocument.id, "revision", revisionNote); if (!result.ok) return toast({ title: "Gagal meminta revisi", description: result.message, variant: "danger" }); } setDocuments((current) => current.map((item) => item.name === revisionDocument.name ? { ...item, status: "revision", revisionNumber: item.revisionNumber + 1 } : item)); setRevisionDocument(null); setRevisionNote(""); };
  const openPreview = async (document: DocumentItem) => {
    if (!document.fileUrl) return;
    setPreviewLoading(true);
    const result = await getRegistrationProofUrl(document.fileUrl, document.file ?? undefined);
    setPreviewLoading(false);
    if (!result.ok) return toast({ title: "Preview gagal dibuka", description: result.message, variant: "warning" });
    setPreviewDocument({ ...document, fileUrl: result.url });
  };
  const upload = async () => { if (!uploadDocument || !uploadFile) return; const formData = new FormData(); formData.set("file", uploadFile); const result = await uploadParticipantDocument(registrationNumber, uploadDocument.name, formData); if (!result.ok) return toast({ title: "Upload gagal", description: result.message, variant: "danger" }); const fileUrl = URL.createObjectURL(uploadFile); setDocuments((current) => current.map((item) => item.name === uploadDocument.name ? { ...item, file: result.fileName ?? uploadFile.name, fileUrl, status: "revision", revisionUploaded: item.status === "approved" } : item)); toast({ title: "Dokumen berhasil diunggah", description: `${result.fileName ?? uploadFile.name} disimpan ke Google Drive.`, variant: "success" }); setUploadDocument(null); setUploadFile(null); };
  return <><div className="grid gap-4 sm:grid-cols-2">{documents.map((document) => <Card key={document.name}><div className="flex items-start gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background-alt"><FileText className="h-5 w-5 text-muted" /></div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="font-medium text-foreground">{document.name}</p><p className="mt-1 text-xs leading-5 text-muted">{document.description}</p></div>{document.status === "approved" ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success-600" /> : <UploadCloud className="h-4 w-4 shrink-0 text-muted" />}</div><div className="mt-4 flex justify-end">{document.file && <span className="truncate text-xs text-muted">{document.file}</span>}</div><div className="mt-4 flex items-center gap-2"><Badge variant={document.status === "approved" ? "success" : document.status === "revision" ? "info" : document.status === "rejected" ? "danger" : document.file ? "warning" : "default"} dot>{getDisplayStatus(document)}</Badge><Button size="sm" variant="outline" onClick={() => void openPreview(document)} disabled={!document.fileUrl || previewLoading}><Eye className="h-3.5 w-3.5" />{previewLoading ? "Menyiapkan..." : "Preview"}</Button></div>{(document.status !== "approved" || document.revisionUploaded) && <div className="mt-4 grid grid-cols-2 gap-2"><Button size="sm" variant="outline" onClick={() => updateStatus(document, "approved")}><Check className="h-3.5 w-3.5" />Setujui</Button><Button size="sm" variant="outline" onClick={() => updateStatus(document, "rejected")}><X className="h-3.5 w-3.5" />Tolak</Button><Button size="sm" variant="outline" onClick={() => setRevisionDocument(document)}>Minta revisi</Button><Button size="sm" variant="outline" onClick={() => setUploadDocument(document)}><UploadCloud className="h-3.5 w-3.5" />Upload</Button></div>}</div></div></Card>)}</div><Dialog open={previewDocument !== null} onClose={() => setPreviewDocument(null)} title={`Preview ${previewDocument?.name ?? "dokumen"}`} description={previewDocument?.file ?? "Pratinjau dokumen"} footer={<><Button variant="outline" onClick={() => setPreviewDocument(null)}>Tutup</Button>{previewDocument?.fileUrl && <Button onClick={() => window.open(previewDocument.fileUrl!, "_blank", "noopener,noreferrer")}><ExternalLink className="h-3.5 w-3.5" />Buka di tab baru</Button>}</>}>{previewDocument && isPdf(previewDocument.file) ? <iframe title="Preview dokumen" src={previewDocument.fileUrl ?? undefined} className="h-96 w-full rounded-lg bg-white" /> : previewDocument?.fileUrl ? <img src={previewDocument.fileUrl} alt={`Preview ${previewDocument.file ?? "dokumen"}`} className="max-h-96 w-full rounded-lg bg-background-alt object-contain" /> : null}</Dialog><Dialog open={revisionDocument !== null} onClose={() => setRevisionDocument(null)} title="Minta revisi dokumen" description={`Jelaskan alasan revisi untuk ${revisionDocument?.name ?? "dokumen"}.`} footer={<><Button variant="outline" onClick={() => setRevisionDocument(null)}>Batal</Button><Button onClick={requestRevision} disabled={!revisionNote.trim()}>Kirim permintaan revisi</Button></>}><Textarea label="Keterangan revisi" required value={revisionNote} onChange={(event) => setRevisionNote(event.target.value)} /></Dialog><Dialog open={uploadDocument !== null} onClose={() => { setUploadDocument(null); setUploadFile(null); }} title="Upload dokumen peserta" description={`Pilih file untuk ${uploadDocument?.name ?? "dokumen"}.`} footer={<><Button variant="outline" onClick={() => setUploadDocument(null)}>Batal</Button><Button onClick={upload} disabled={!uploadFile}>Upload dokumen</Button></>}><input className="block w-full text-sm" type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} /></Dialog></>;
}
