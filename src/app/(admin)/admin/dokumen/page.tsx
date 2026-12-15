"use client";

import { useCallback, useEffect, useState } from "react";
import { FileUp } from "lucide-react";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { getAdminDocuments, type AdminDocument } from "./actions";
import { reviewAdminDocument } from "./[documentId]/actions";
import { toast } from "@/components/ui/toast";

export default function DokumenPage() {
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [revisionDoc, setRevisionDoc] = useState<AdminDocument | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [revisionError, setRevisionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadDocuments = useCallback(async () => {
    const result = await getAdminDocuments();
    if (result.error) {
      toast({ title: "Gagal memuat dokumen", description: result.error, variant: "danger" });
    }
    setDocuments(result.data);
  }, []);

  useEffect(() => {
    let active = true;
    getAdminDocuments().then((result) => {
      if (!active) return;
      if (result.error) {
        toast({ title: "Gagal memuat dokumen", description: result.error, variant: "danger" });
      }
      setDocuments(result.data);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmReview = async (item: AdminDocument, action: "approve" | "reject") => {
    const nextStatus = action === "approve" ? "approved" : "rejected";
    const result = await reviewAdminDocument(item.id, nextStatus);
    if (result.error) {
      toast({ title: "Gagal memperbarui status", description: result.error, variant: "danger" });
      return;
    }
    toast({
      title: action === "approve" ? "Dokumen disetujui" : "Dokumen ditolak",
      description: "Status dokumen diperbarui dan notifikasi WhatsApp dikirim ke peserta.",
      variant: action === "approve" ? "success" : "warning",
    });
    await loadDocuments();
  };

  const submitRevision = async () => {
    if (!revisionDoc || busy) return;
    if (!revisionNote.trim()) {
      setRevisionError("Catatan revisi wajib diisi.");
      return;
    }
    setBusy(true);
    try {
      const result = await reviewAdminDocument(revisionDoc.id, "revision", revisionNote.trim());
      if (result.error) {
        setRevisionError(result.error);
        return;
      }
      setRevisionDoc(null);
      setRevisionNote("");
      setRevisionError(null);
      toast({
        title: "Permintaan revisi dikirim",
        description: "Status dokumen diperbarui dan catatan revisi dikirim ke peserta.",
        variant: "success",
      });
      await loadDocuments();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminTablePage
        title="Dokumen"
        description="Periksa dan kelola dokumen peserta."
        action={
          <Button>
            <FileUp className="h-4 w-4" />
            Export Data
          </Button>
        }
        data={documents}
        keyExtractor={(item) => item.id}
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "pending_review", label: "Menunggu Review" },
              { value: "approved", label: "Disetujui" },
              { value: "needs_revision", label: "Perlu Revisi" },
              { value: "rejected", label: "Ditolak" },
            ],
          },
          {
            key: "type",
            label: "Jenis",
            options: [
              { value: "Paspor", label: "Paspor" },
              { value: "KTP", label: "KTP" },
              { value: "Ijazah", label: "Ijazah" },
              { value: "Transkrip", label: "Transkrip" },
            ],
          },
        ]}
        searchPlaceholder="Cari peserta atau jenis dokumen..."
        columns={[
          { key: "id", label: "ID Dokumen", render: (item) => <span className="font-mono text-xs text-muted">{item.id}</span> },
          { key: "student", label: "Peserta", render: (item) => <span className="font-medium text-foreground">{item.student}</span> },
          { key: "type", label: "Jenis Dokumen", render: (item) => <span>{item.type}</span> },
          { key: "version", label: "Versi", render: (item) => <span className="rounded bg-background-alt px-2 py-1 text-xs">{item.version}</span> },
          { key: "date", label: "Diunggah", render: (item) => <span className="text-muted">{item.uploadedAt}</span> },
          { key: "status", label: "Status", render: (item) => <StatusBadge status={item.status} /> },
          {
            key: "actions",
            label: "",
            className: "w-12 text-right",
            render: (item) => (
              <AdminActionMenu
                viewHref={`/admin/dokumen/${item.id}`}
                detailLabel="Detail Dokumen"
                approveLabel="Setujui"
                readOnly={item.status === "approved"}
                onConfirmAction={(action) => handleConfirmReview(item, action)}
                onRequestRevision={() => {
                  setRevisionDoc(item);
                  setRevisionNote("");
                  setRevisionError(null);
                }}
              />
            ),
          },
        ]}
      />
      <Dialog
        open={revisionDoc !== null}
        onClose={() => {
          if (!busy) {
            setRevisionDoc(null);
            setRevisionError(null);
          }
        }}
        title="Minta revisi dokumen"
        description={
          revisionDoc
            ? `Jelaskan bagian dokumen ${revisionDoc.type} (${revisionDoc.student}) yang perlu diperbaiki.`
            : "Jelaskan bagian dokumen yang perlu diperbaiki oleh peserta."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setRevisionDoc(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="primary" onClick={submitRevision} isLoading={busy}>
              Kirim permintaan revisi
            </Button>
          </>
        }
      >
        <label className="flex flex-col gap-2 text-sm font-medium text-foreground" htmlFor="table-revision-note">
          <span>
            Catatan revisi <span className="text-danger-600">*</span>
          </span>
          <textarea
            id="table-revision-note"
            value={revisionNote}
            onChange={(event) => {
              setRevisionNote(event.target.value);
              if (revisionError) setRevisionError(null);
            }}
            placeholder="Contoh: Mohon unggah ulang paspor dengan foto dan data yang lebih jelas."
            rows={5}
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
            required
          />
          {revisionError && <span className="text-xs font-normal text-danger-600">{revisionError}</span>}
        </label>
      </Dialog>
    </>
  );
}



