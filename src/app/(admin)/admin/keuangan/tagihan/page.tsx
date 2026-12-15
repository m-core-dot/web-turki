"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown, ExternalLink, Plus, Receipt, Search, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  fetchAcceptedParticipantsForBilling,
  saveParticipantBill,
  verifyParticipantBill,
  type AcceptedParticipantBillingRow,
  type BillItemInput,
} from "./actions";

const PRESET_ITEMS: Array<{ itemKey: string; label: string }> = [
  { itemKey: "re_registration", label: "Biaya daftar ulang kampus" },
  { itemKey: "departure_package", label: "Biaya paket keberangkatan" },
  { itemKey: "housing_addon", label: "Biaya Add-on rumah" },
];

type PresetState = Record<string, { enabled: boolean; amount: string }>;
type CustomRow = { id: string; label: string; amount: string };

const billStatusConfig: Record<
  string,
  { label: string; variant: "default" | "info" | "warning" | "success" | "danger" }
> = {
  none: { label: "Belum ditagih", variant: "default" },
  unpaid: { label: "Belum bayar", variant: "warning" },
  waiting_verification: { label: "Menunggu verifikasi", variant: "info" },
  verified: { label: "Lunas", variant: "success" },
  rejected: { label: "Ditolak", variant: "danger" },
};

function formatRp(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

function formatNominalInput(value: string | number) {
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("id-ID");
}

function parseNominalNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export default function AcceptedBillingPage() {
  const [rows, setRows] = useState<AcceptedParticipantBillingRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [universityFilter, setUniversityFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingRow, setEditingRow] = useState<AcceptedParticipantBillingRow | null>(null);
  const [billTitle, setBillTitle] = useState("Tagihan Daftar Ulang & Keberangkatan");
  const [presets, setPresets] = useState<PresetState>({});
  const [customItems, setCustomItems] = useState<CustomRow[]>([]);
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const universityOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.university).filter(Boolean))).sort(),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      const stKey = row.bill?.status ?? "none";
      if (statusFilter && stKey !== statusFilter) return false;
      if (universityFilter && row.university !== universityFilter) return false;
      if (!q) return true;
      const hay = [
        row.participantName,
        row.registrationNumber,
        row.university,
        row.acceptedMajor ?? "",
        row.bill?.billNumber ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rows, search, statusFilter, universityFilter]);

  const reload = async () => {
    const result = await fetchAcceptedParticipantsForBilling();
    if (result.ok) {
      setRows(result.data);
      setError("");
    } else {
      setError(result.message);
    }
  };

  useEffect(() => {
    let active = true;
    fetchAcceptedParticipantsForBilling()
      .then((result) => {
        if (!active) return;
        if (result.ok) setRows(result.data);
        else setError(result.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openEditor = (row: AcceptedParticipantBillingRow) => {
    const existing = row.bill;
    const nextPresets: PresetState = {};
    for (const preset of PRESET_ITEMS) {
      const found = existing?.items.find((it) => it.itemKey === preset.itemKey);
      nextPresets[preset.itemKey] = {
        enabled: found ? true : preset.itemKey !== "housing_addon" && !existing,
        amount: found ? formatNominalInput(found.amount) : "",
      };
    }
    const nextCustom: CustomRow[] = (existing?.items ?? [])
      .filter((it) => !PRESET_ITEMS.some((p) => p.itemKey === it.itemKey))
      .map((it) => ({ id: it.id, label: it.label, amount: formatNominalInput(it.amount) }));

    setBillTitle(existing?.title ?? "Tagihan Daftar Ulang & Keberangkatan");
    setPresets(nextPresets);
    setCustomItems(nextCustom);
    setDueDate(existing?.dueDate ?? "");
    setNotes(existing?.notes ?? "");
    setSendWhatsApp(!existing);
    setEditingRow(row);
  };

  const liveTotal = (() => {
    let total = 0;
    for (const preset of PRESET_ITEMS) {
      const st = presets[preset.itemKey];
      if (st?.enabled) total += parseNominalNumber(st.amount);
    }
    for (const row of customItems) {
      total += parseNominalNumber(row.amount);
    }
    return total;
  })();

  const handleSave = async () => {
    if (!editingRow || saving) return;
    const items: BillItemInput[] = [];
    for (const preset of PRESET_ITEMS) {
      const st = presets[preset.itemKey];
      const num = st ? parseNominalNumber(st.amount) : 0;
      if (st?.enabled && num > 0) {
        items.push({ itemKey: preset.itemKey, label: preset.label, amount: num });
      }
    }
    for (const row of customItems) {
      const num = parseNominalNumber(row.amount);
      if (row.label.trim() && num > 0) {
        items.push({ itemKey: "custom", label: row.label.trim(), amount: num });
      }
    }

    if (items.length === 0) {
      toast({
        title: "Item tagihan kosong",
        description: "Aktifkan dan isi nominal minimal satu komponen biaya.",
        variant: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      const result = await saveParticipantBill({
        billId: editingRow.bill?.id,
        applicationId: editingRow.applicationId,
        registrationNumber: editingRow.registrationNumber,
        participantName: editingRow.participantName,
        universityName: editingRow.university,
        acceptedMajor: editingRow.acceptedMajor,
        whatsappPhone: editingRow.whatsappPhone,
        title: billTitle,
        dueDate: dueDate || null,
        notes: notes || null,
        items,
        sendWhatsApp,
      });

      if (!result.ok) {
        toast({ title: "Gagal menyimpan tagihan", description: result.message, variant: "danger" });
        return;
      }

      toast({
        title: editingRow.bill ? "Tagihan & invoice diperbarui" : "Tagihan & invoice dibuat",
        description: `${result.billNumber} · ${result.invoiceNumber} berhasil disimpan.`,
        variant: "success",
      });
      setEditingRow(null);
      await reload();
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (billId: string, nextStatus: "verified" | "rejected") => {
    setVerifyingId(billId);
    try {
      const result = await verifyParticipantBill(billId, nextStatus);
      if (!result.ok) {
        toast({ title: "Gagal memperbarui status", description: result.message, variant: "danger" });
        return;
      }
      toast({
        title: nextStatus === "verified" ? "Pembayaran diverifikasi" : "Pembayaran ditolak",
        variant: nextStatus === "verified" ? "success" : "warning",
      });
      await reload();
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Link href="/admin/keuangan" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Kembali ke keuangan
      </Link>

      <PageHeader
        title="Tagihan Peserta Diterima"
        description="Atur biaya daftar ulang kampus, paket keberangkatan, add-on rumah, dan biaya custom untuk peserta yang sudah diterima."
      />

      {loading && <p className="py-10 text-center text-sm text-muted">Memuat daftar peserta diterima...</p>}
      {error && <p className="rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</p>}

      {!loading && !error && rows.length === 0 && (
        <Card>
          <p className="py-8 text-center text-sm text-muted">
            Belum ada peserta dengan status aplikasi Diterima.
          </p>
        </Card>
      )}

      {!loading && !error && rows.length > 0 && (
        <Card padding="none">
          <div className="flex flex-col gap-3 border-b border-border px-5 py-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="relative w-full max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari peserta, kampus, atau no. tagihan..."
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </div>

            <label className="flex min-w-40 flex-col gap-1 text-xs font-medium text-muted">
              Status
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="">Semua</option>
                <option value="none">Belum ditagih</option>
                <option value="unpaid">Belum bayar</option>
                <option value="waiting_verification">Menunggu verifikasi</option>
                <option value="verified">Lunas</option>
                <option value="rejected">Ditolak</option>
              </select>
            </label>

            <label className="flex min-w-44 flex-col gap-1 text-xs font-medium text-muted">
              Universitas
              <select
                value={universityFilter}
                onChange={(event) => setUniversityFilter(event.target.value)}
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm font-normal text-foreground outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="">Semua</option>
                {universityOptions.map((univ) => (
                  <option key={univ} value={univ}>
                    {univ}
                  </option>
                ))}
              </select>
            </label>

            {(search || statusFilter || universityFilter) && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                  setUniversityFilter("");
                }}
              >
                Reset
              </Button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-background-alt/50">
                  <th className="w-10 px-4 py-3" aria-label="Detail" />
                  <th className="px-4 py-3 font-medium text-muted">Peserta</th>
                  <th className="px-4 py-3 font-medium text-muted">Universitas & Jurusan</th>
                  <th className="px-4 py-3 font-medium text-muted">No. Tagihan</th>
                  <th className="px-4 py-3 text-right font-medium text-muted">Total</th>
                  <th className="px-4 py-3 font-medium text-muted">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-muted">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-muted">
                      Tidak ada data yang cocok dengan pencarian atau filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => {
                  const stKey = row.bill?.status ?? "none";
                  const badge = billStatusConfig[stKey] ?? billStatusConfig.none;
                  const isVerified = row.bill?.status === "verified";
                  const isExpanded = expandedId === row.applicationId;

                  return (
                    <Fragment key={row.applicationId}>
                      <tr
                        onClick={() =>
                          setExpandedId((prev) => (prev === row.applicationId ? null : row.applicationId))
                        }
                        aria-expanded={isExpanded}
                        className="cursor-pointer transition-colors hover:bg-background-alt/40"
                      >
                        <td className="px-4 py-3.5 text-muted">
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180 text-primary-700" : ""}`}
                            aria-hidden="true"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-foreground">{row.participantName}</p>
                          <p className="font-mono text-xs text-muted">{row.registrationNumber}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-foreground">
                            {row.university} ({row.intake})
                          </p>
                          {row.acceptedMajor && (
                            <p className="text-xs text-muted">{row.acceptedMajor}</p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-muted">
                          {row.bill?.billNumber ?? "-"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-foreground">
                          {row.bill ? formatRp(row.bill.totalAmount) : "-"}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={badge.variant} dot>
                            {badge.label}
                          </Badge>
                        </td>
                        <td
                          className="px-4 py-3.5 text-right"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {row.bill?.proofUrl && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => window.open(row.bill!.proofUrl!, "_blank", "noopener,noreferrer")}
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Bukti
                              </Button>
                            )}
                            {row.bill?.status === "waiting_verification" && (
                              <>
                                <Button
                                  size="sm"
                                  disabled={verifyingId === row.bill.id}
                                  onClick={() => void handleVerify(row.bill!.id, "verified")}
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Verifikasi
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={verifyingId === row.bill.id}
                                  onClick={() => void handleVerify(row.bill!.id, "rejected")}
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Tolak
                                </Button>
                              </>
                            )}
                            {!isVerified && (
                              <Button
                                size="sm"
                                variant={row.bill ? "outline" : "primary"}
                                onClick={() => openEditor(row)}
                              >
                                <Receipt className="h-3.5 w-3.5" />
                                {row.bill ? "Atur" : "Buat Tagihan"}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-background-alt/35">
                          <td colSpan={7} className="px-5 py-4">
                            {row.bill ? (
                              <div className="space-y-3 rounded-xl border border-border bg-surface p-4 text-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                                  <div>
                                    <p className="font-semibold text-foreground">{row.bill.title}</p>
                                    <p className="font-mono text-xs text-muted">{row.bill.billNumber}</p>
                                  </div>
                                  {row.bill.dueDate && (
                                    <span className="text-xs text-muted">
                                      Jatuh tempo:{" "}
                                      <strong className="text-foreground">
                                        {new Date(row.bill.dueDate).toLocaleDateString("id-ID")}
                                      </strong>
                                    </span>
                                  )}
                                </div>
                                <ul className="space-y-1.5 text-xs text-muted">
                                  {row.bill.items.map((item) => (
                                    <li key={item.id} className="flex items-center justify-between gap-4">
                                      <span>{item.label}</span>
                                      <span className="font-medium tabular-nums text-foreground">
                                        {formatRp(item.amount)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                                <div className="flex items-center justify-between border-t border-border pt-2.5 font-semibold text-foreground">
                                  <span>Total tagihan</span>
                                  <span className="tabular-nums text-primary-700">
                                    {formatRp(row.bill.totalAmount)}
                                  </span>
                                </div>
                                {row.bill.notes && (
                                  <p className="rounded-lg bg-background-alt px-3 py-2 text-xs text-muted">
                                    Catatan: {row.bill.notes}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-surface px-4 py-3 text-sm">
                                <p className="text-muted">
                                  Belum ada rincian tagihan untuk {row.participantName}.
                                </p>
                                <Button size="sm" onClick={() => openEditor(row)}>
                                  <Receipt className="h-4 w-4" />
                                  Buat Tagihan
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Dialog
        open={editingRow !== null}
        onClose={() => !saving && setEditingRow(null)}
        title={editingRow?.bill ? "Atur Tagihan Peserta" : "Buat Tagihan Peserta"}
        description={
          editingRow
            ? `${editingRow.participantName} · ${editingRow.university}${editingRow.acceptedMajor ? ` (${editingRow.acceptedMajor})` : ""}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditingRow(null)} disabled={saving}>
              Batal
            </Button>
            <Button onClick={handleSave} isLoading={saving}>
              Simpan & Kirim Tagihan
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Input
            label="Judul tagihan"
            value={billTitle}
            onChange={(e) => setBillTitle(e.target.value)}
            placeholder="Tagihan Daftar Ulang & Keberangkatan"
          />

          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Komponen biaya utama</p>
            {PRESET_ITEMS.map((preset) => {
              const st = presets[preset.itemKey] ?? { enabled: false, amount: "" };
              return (
                <div
                  key={preset.itemKey}
                  className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={st.enabled}
                      onChange={(e) =>
                        setPresets((prev) => ({
                          ...prev,
                          [preset.itemKey]: { ...st, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-border text-primary-700"
                    />
                    <span>{preset.label}</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!st.enabled}
                    value={st.amount}
                    onChange={(e) =>
                      setPresets((prev) => ({
                        ...prev,
                        [preset.itemKey]: { ...st, amount: formatNominalInput(e.target.value) },
                      }))
                    }
                    placeholder="Nominal (Rp)"
                    className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm tabular-nums text-foreground disabled:bg-background-alt disabled:opacity-60 sm:w-48"
                  />
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">Biaya lainnya (Custom)</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setCustomItems((prev) => [...prev, { id: String(Date.now()), label: "", amount: "" }])
                }
              >
                <Plus className="h-4 w-4" />
                Tambah biaya
              </Button>
            </div>
            {customItems.length === 0 && (
              <p className="text-xs text-muted">Klik &ldquo;Tambah biaya&rdquo; jika ada biaya tambahan lain.</p>
            )}
            {customItems.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) =>
                    setCustomItems((prev) =>
                      prev.map((row) => (row.id === item.id ? { ...row, label: e.target.value } : row))
                    )
                  }
                  placeholder="Nama biaya (mis. Pengurusan visa)"
                  className="h-10 flex-1 rounded-lg border border-border bg-white px-3 text-sm text-foreground"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={item.amount}
                  onChange={(e) =>
                    setCustomItems((prev) =>
                      prev.map((row) =>
                        row.id === item.id ? { ...row, amount: formatNominalInput(e.target.value) } : row
                      )
                    )
                  }
                  placeholder="Nominal (Rp)"
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm tabular-nums text-foreground sm:w-40"
                />
                <button
                  type="button"
                  aria-label="Hapus item biaya"
                  onClick={() => setCustomItems((prev) => prev.filter((row) => row.id !== item.id))}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-border text-danger-600 hover:bg-danger-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Jatuh tempo (opsional)"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <div className="flex flex-col justify-end rounded-xl border border-primary-100 bg-primary-50 px-4 py-2.5">
              <span className="text-xs font-medium text-primary-700">Total tagihan</span>
              <span className="text-lg font-bold tabular-nums text-primary-800">{formatRp(liveTotal)}</span>
            </div>
          </div>

          <label className="block space-y-1.5 text-sm font-medium text-foreground">
            <span>Catatan pembayaran (opsional)</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Transfer ke rekening BSI Yayasan Mumtaza Bakti Mulya 7125563397"
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
            <input
              type="checkbox"
              checked={sendWhatsApp}
              onChange={(e) => setSendWhatsApp(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary-700"
            />
            <span>Kirim rincian tagihan ke WhatsApp peserta</span>
          </label>
        </div>
      </Dialog>
    </div>
  );
}
