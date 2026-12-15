"use client";

import { useCallback, useEffect, useState } from "react";
import { GraduationCap, Plus } from "lucide-react";
import { AdminActionMenu } from "@/components/shared/admin-action-menu";
import { AdminTablePage } from "@/components/shared/admin-table-page";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  createAlumniFromBills,
  fetchAlumni,
  fetchEligibleAlumniCandidates,
  type AdminAlumniRow,
  type EligibleAlumniCandidate,
} from "./actions";

export default function AlumniPage() {
  const [alumni, setAlumni] = useState<AdminAlumniRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [candidates, setCandidates] = useState<EligibleAlumniCandidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [selectedBillIds, setSelectedBillIds] = useState<string[]>([]);
  const [graduationYear, setGraduationYear] = useState("");
  const [studyStatus, setStudyStatus] = useState<"Lulus" | "Sedang Berjalan">("Sedang Berjalan");
  const [saving, setSaving] = useState(false);

  const reloadAlumni = useCallback(async () => {
    const result = await fetchAlumni();
    if (!result.ok) {
      toast({ title: "Gagal memuat data alumni", description: result.message, variant: "danger" });
    }
    setAlumni(result.data);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAlumni()
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          toast({ title: "Gagal memuat data alumni", description: result.message, variant: "danger" });
        }
        setAlumni(result.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAddModal = async () => {
    setAddOpen(true);
    setCandidatesLoading(true);
    setSelectedBillIds([]);
    setGraduationYear("");
    setStudyStatus("Sedang Berjalan");
    try {
      const result = await fetchEligibleAlumniCandidates();
      if (!result.ok) {
        toast({ title: "Gagal memuat kandidat alumni", description: result.message, variant: "danger" });
        setCandidates([]);
        return;
      }
      setCandidates(result.data);
      if (result.data[0]) {
        setSelectedBillIds([result.data[0].billId]);
        setGraduationYear(result.data[0].defaultGraduationYear);
      }
    } finally {
      setCandidatesLoading(false);
    }
  };

  const toggleCandidate = (billId: string) => {
    setSelectedBillIds((prev) =>
      prev.includes(billId) ? prev.filter((id) => id !== billId) : [...prev, billId]
    );
  };

  const allSelected = candidates.length > 0 && selectedBillIds.length === candidates.length;

  const toggleAllCandidates = () => {
    if (allSelected) {
      setSelectedBillIds([]);
    } else {
      setSelectedBillIds(candidates.map((c) => c.billId));
    }
  };

  const handleCreate = async () => {
    if (selectedBillIds.length === 0 || saving) return;
    setSaving(true);
    try {
      const result = await createAlumniFromBills({
        billIds: selectedBillIds,
        graduationYear,
        studyStatus,
      });
      if (!result.ok) {
        toast({ title: "Gagal menambah alumni", description: result.message, variant: "danger" });
        return;
      }
      toast({
        title: "Alumni ditambahkan",
        description:
          result.createdCount === 1
            ? `ID Alumni ${result.alumniNumbers[0]} berhasil dibuat.`
            : `${result.createdCount} alumni berhasil ditambahkan (${result.alumniNumbers.join(", ")}).`,
        variant: "success",
      });
      setAddOpen(false);
      await reloadAlumni();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="py-10 text-center text-sm text-muted">Memuat data alumni...</p>;
  }

  const graduationYears = [...new Set(alumni.map((item) => item.graduationYear))].sort();

  return (
    <>
      <AdminTablePage
        title="Alumni"
        description="Kelola data alumni dan pantau riwayat pendidikan peserta MTAS."
        action={
          <Button type="button" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Tambah Alumni
          </Button>
        }
        data={alumni}
        keyExtractor={(item) => item.id}
        filters={[
          {
            key: "graduationYear",
            label: "Tahun Lulus",
            options: graduationYears.map((value) => ({ value, label: value })),
          },
          {
            key: "studyStatus",
            label: "Status",
            options: [
              { value: "Lulus", label: "Lulus" },
              { value: "Sedang Berjalan", label: "Sedang Berjalan" },
            ],
          },
        ]}
        searchPlaceholder="Cari nama, email, atau ID alumni..."
        columns={[
          {
            key: "alumniNumber",
            label: "ID Alumni",
            render: (item) => <span className="font-mono text-xs font-semibold text-primary-700">{item.alumniNumber}</span>,
          },
          {
            key: "name",
            label: "Alumni",
            render: (item) => (
              <div>
                <p className="font-medium text-foreground">{item.name}</p>
                <p className="text-xs text-muted">{item.email}</p>
              </div>
            ),
          },
          {
            key: "destination",
            label: "Universitas",
            render: (item) => (
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 shrink-0 text-primary-700" />
                <div>
                  <span>{item.destination}</span>
                  {item.acceptedMajor && <p className="text-xs text-muted">{item.acceptedMajor}</p>}
                </div>
              </div>
            ),
          },
          {
            key: "graduationYear",
            label: "Est. Lulus",
            render: (item) => <span className="text-muted">{item.graduationYear}</span>,
          },
          {
            key: "studyStatus",
            label: "Status",
            render: (item) => (
              <StatusBadge status={item.studyStatus === "Lulus" ? "approved" : "under_review"} />
            ),
          },
          {
            key: "actions",
            label: "",
            className: "w-12 text-right",
            render: (item) => <AdminActionMenu viewHref={`/admin/peserta/${item.studentId}`} readOnly />,
          },
        ]}
      />

      <Dialog
        open={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        title="Tambah Alumni"
        description="Pilih peserta dari Tagihan Peserta Diterima yang status pembayarannya sudah Lunas."
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button
              onClick={handleCreate}
              disabled={selectedBillIds.length === 0 || saving}
              isLoading={saving}
            >
              {selectedBillIds.length > 0 ? `Simpan Alumni (${selectedBillIds.length})` : "Simpan Alumni"}
            </Button>
          </>
        }
      >
        {candidatesLoading ? (
          <p className="py-6 text-center text-sm text-muted">Memuat daftar peserta lunas...</p>
        ) : candidates.length === 0 ? (
          <p className="rounded-xl border border-border bg-background-alt/50 p-4 text-center text-sm text-muted">
            Belum ada peserta berstatus pembayaran Lunas yang belum terdaftar sebagai alumni.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Peserta Diterima (Lunas)</span>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-primary-700">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAllCandidates}
                    className="h-4 w-4 rounded border-border text-primary-700"
                  />
                  <span>Pilih semua ({candidates.length})</span>
                </label>
              </div>

              <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-white">
                {candidates.map((c) => {
                  const checked = selectedBillIds.includes(c.billId);
                  return (
                    <label
                      key={c.billId}
                      className="flex cursor-pointer items-start gap-3 px-3.5 py-2.5 transition-colors hover:bg-background-alt/50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCandidate(c.billId)}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-border text-primary-700"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-foreground">{c.fullName}</p>
                          <span className="font-mono text-[11px] text-muted">{c.billNumber}</span>
                        </div>
                        <p className="text-xs text-muted">
                          {c.universityName}
                          {c.acceptedMajor ? ` · ${c.acceptedMajor}` : ""}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          No. Reg asal: <span className="font-mono">{c.registrationNumber}</span> → otomatis dibuatkan ID Alumni
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Estimasi Tahun Lulus"
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                placeholder="2030"
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-foreground" htmlFor="alumni-study-status">
                  Status Studi
                </label>
                <select
                  id="alumni-study-status"
                  value={studyStatus}
                  onChange={(e) => setStudyStatus(e.target.value as "Lulus" | "Sedang Berjalan")}
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                >
                  <option value="Sedang Berjalan">Sedang Berjalan</option>
                  <option value="Lulus">Lulus</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
