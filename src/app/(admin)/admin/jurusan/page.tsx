"use client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, BookOpen, CheckCircle2, Download, FileUp, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { DataTable } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MasterCrudDialog } from "@/components/shared/master-crud-dialog";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { createFacultyMajor, fetchFacultyMajors, fetchUniversitiesForMajorForm, importFacultyMajors, updateFacultyMajor, type FacultyMajor } from "./actions";
import * as XLSX from "xlsx";

export default function JurusanPage() {
  const [items, setItems] = useState<FacultyMajor[]>([]);
  const [universities, setUniversities] = useState<Array<{ id: string; name: string; city: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FacultyMajor | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportQuery, setExportQuery] = useState("");
  const [selectedExportUniversities, setSelectedExportUniversities] = useState<string[]>([]);
  const [importRows, setImportRows] = useState<Array<Record<string, unknown>>>([]);
  const [importError, setImportError] = useState("");
  const [importing, setImporting] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const downloadTemplate = () => { const worksheet = XLSX.utils.aoa_to_sheet([["name", "university", "faculty", "degree", "academicYear", "semesterFee", "currency", "status"], ["Computer Engineering", "Istanbul University", "Faculty of Engineering", "Bachelor", "2026/2027", 25000, "TRY", "active"]]); const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Fakultas dan Jurusan"); XLSX.writeFile(workbook, "template-fakultas-dan-jurusan.xlsx"); };
  const exportData = () => { setSelectedExportUniversities([]); setExportQuery(""); setExportOpen(true); };
  const downloadExport = () => { const rows = items.filter((item) => selectedExportUniversities.includes(item.university)).map((item) => ({ name: item.name, university: item.university, faculty: item.faculty, degree: item.degree, academicYear: item.academicYear ?? "", semesterFee: item.semesterFee ?? "", currency: item.currency, status: item.status })); const worksheet = XLSX.utils.json_to_sheet(rows, { header: ["name", "university", "faculty", "degree", "academicYear", "semesterFee", "currency", "status"] }); worksheet["!cols"] = [{ wch: 36 }, { wch: 28 }, { wch: 42 }, { wch: 14 }, { wch: 16 }, { wch: 12 }]; const workbook = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(workbook, worksheet, "Fakultas dan Jurusan"); XLSX.writeFile(workbook, `data-fakultas-dan-jurusan-${new Date().toISOString().slice(0, 10)}.xlsx`); setExportOpen(false); toast({ title: "Export berhasil", description: `${rows.length} data dari ${selectedExportUniversities.length} kampus siap diperbarui lalu diimpor kembali.`, variant: "success" }); };
  const processImport = async () => {
    const validRows = importRows.filter((row) => row._valid).map((row) => {
      const university = universities.find((item) => item.name === String(row.university).trim());
      return { name: String(row.name).trim(), universityId: university?.id ?? "", faculty: String(row.faculty).trim(), degree: String(row.degree).trim(), academicYear: String(row.academicYear ?? "").trim() || null, semesterFee: Number(row.semesterFee), currency: String(row.currency || "TRY").trim() as "TRY" | "USD", status: String(row.status).trim() as "active" | "inactive" };
    });
    if (validRows.length === 0 || importError) return;
    setImporting(true);
    try {
      const result = await importFacultyMajors(validRows);
      const refreshed = await fetchFacultyMajors();
      if (refreshed.ok) setItems(refreshed.data);
      setImportOpen(false);
      toast({ title: "Import berhasil", description: `${result.updated} data diperbarui, ${result.created} data baru ditambahkan.`, variant: "success" });
    } catch (importProcessError) {
      const message = importProcessError instanceof Error ? importProcessError.message : "Import gagal diproses.";
      setImportError(message.includes("majors_code_key") || message.includes("duplicate key") ? "Import gagal: kode internal jurusan bentrok. Silakan coba lagi; data yang sama akan diperbarui otomatis." : message);
    } finally {
      setImporting(false);
    }
  };
  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const workbook = XLSX.read(reader.result, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
        const required = ["name", "university", "faculty", "degree", "semesterFee", "currency", "status"];
        const errors = rows.flatMap((row, index) => required.filter((key) => !String(row[key] ?? "").trim()).map((key) => `Baris ${index + 2}: ${key} wajib diisi.`));
        const validDegrees = new Set(["Bachelor", "Master", "Doctoral"]);
        rows.forEach((row, index) => {
          if (!validDegrees.has(String(row.degree).trim())) errors.push(`Baris ${index + 2}: degree harus Bachelor, Master, atau Doctoral.`);
          if (!new Set(["active", "inactive"]).has(String(row.status).trim())) errors.push(`Baris ${index + 2}: status harus active atau inactive.`);
          if (!universities.some((university) => university.name === String(row.university).trim())) errors.push(`Baris ${index + 2}: universitas tidak ditemukan atau tidak aktif.`);
        });
        setImportRows(rows.map((row, index) => ({ ...row, _valid: errors.filter((error) => error.startsWith(`Baris ${index + 2}:`)).length === 0 })));
        setImportError(errors.join(" "));
        setImportOpen(true);
      } catch {
        setImportRows([]);
        setImportError("File XLSX tidak dapat dibaca.");
        setImportOpen(true);
      }
    };
    reader.readAsArrayBuffer(file);
  };
  useEffect(() => { const timer = window.setTimeout(() => { void Promise.all([fetchFacultyMajors(), fetchUniversitiesForMajorForm()]).then(([majorsResult, universitiesResult]) => { if (majorsResult.ok) setItems(majorsResult.data); else setError(majorsResult.message); if (universitiesResult.ok) setUniversities(universitiesResult.data); else setError(universitiesResult.message); setLoading(false); }); }, 0); return () => window.clearTimeout(timer); }, []);
  const options = (key: keyof FacultyMajor) => [...new Set(items.map((item) => String(item[key])))].filter(Boolean).sort().map((value) => ({ value, label: value }));
  return <div className="space-y-6"><input ref={importRef} type="file" accept=".xlsx" onChange={handleImportFile} className="hidden" /><PageHeader title="Fakultas dan Jurusan" description="Kelola program studi berdasarkan fakultas dan universitas." action={<div className="flex flex-wrap items-center justify-end gap-2"><DropdownMenu trigger={<span className="inline-flex items-center gap-2"><Download className="h-4 w-4" />Kelola XLSX<MoreHorizontal className="h-4 w-4" /></span>} align="right" items={[{ label: "Download Template", icon: <Download className="h-4 w-4" />, onClick: downloadTemplate }, { label: "Export Data XLSX", icon: <Download className="h-4 w-4" />, onClick: exportData, disabled: loading || items.length === 0 }, { label: "Import Massal XLSX", icon: <FileUp className="h-4 w-4" />, onClick: () => importRef.current?.click() }]} /><Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Tambah Data</Button></div>} />{error && <p className="rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">{error}</p>}{loading ? <p className="py-10 text-center text-sm text-muted">Memuat data fakultas dan jurusan...</p> : <DataTable data={items} keyExtractor={(item) => item.id} searchPlaceholder="Cari nama jurusan..." filters={[{ key: "university", label: "Universitas", options: options("university") }]} columns={[{ key: "name", label: "Jurusan", render: (item) => <div className="flex items-center gap-3"><BookOpen className="h-4 w-4 text-primary-700" /><div><p className="font-medium">{item.name}</p><p className="text-xs text-muted">{item.code}</p></div></div> }, { key: "faculty", label: "Fakultas", render: (item) => item.faculty }, { key: "university", label: "Universitas", render: (item) => item.university }, { key: "degree", label: "Jenjang", render: (item) => <Badge variant="outline">{item.degree}</Badge> }, { key: "academicYear", label: "Tahun ajaran", render: (item) => item.academicYear || "-" }, { key: "semesterFee", label: "Biaya/semester", render: (item) => item.semesterFee ? `${new Intl.NumberFormat("id-ID").format(item.semesterFee)} ${item.currency}` : "-" }, { key: "currency", label: "Mata uang", render: (item) => item.currency === "USD" ? "Dollar (USD)" : "Lira (TRY)" }, { key: "status", label: "Status", render: (item) => <Badge variant={item.status === "active" ? "success" : "default"} dot>{item.status === "active" ? "Aktif" : "Nonaktif"}</Badge> }, { key: "actions", label: "", className: "w-12 text-right", render: (item) => <Button size="sm" variant="ghost" aria-label={`Edit ${item.name}`} onClick={() => { setEditing(item); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button> }]} />}<MasterCrudDialog open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit Fakultas dan Jurusan" : "Tambah Fakultas dan Jurusan"} description={editing ? "Perbarui data program studi." : "Isi data program studi baru."} initialValues={editing ? { name: editing.name, university: editing.university, faculty: editing.faculty, semesterFee: editing.semesterFee === null ? "" : new Intl.NumberFormat("id-ID").format(editing.semesterFee), degree: editing.degree, academicYear: editing.academicYear ?? "", currency: editing.currency, status: editing.status } : { status: "active", degree: "Bachelor", currency: "TRY" }} fields={[{ name: "name", label: "Nama jurusan", placeholder: "Contoh: Computer Engineering" }, { name: "university", label: "Universitas", type: "select", searchable: true, options: universities.map((university) => ({ value: university.name, label: `${university.name} - ${university.city}` })) }, { name: "faculty", label: "Fakultas", placeholder: "Nama fakultas" }, { name: "academicYear", label: "Tahun ajaran", placeholder: "Contoh: 2026/2027", required: false }, { name: "currency", label: "Mata uang biaya", type: "select", options: [{ value: "TRY", label: "Lira Turki (TRY)" }, { value: "USD", label: "Dollar Amerika (USD)" }] }, { name: "semesterFee", label: "Biaya per semester", type: "number", placeholder: "Contoh: 25000" }, { name: "degree", label: "Jenjang", type: "select", options: [{ value: "Bachelor", label: "Bachelor" }, { value: "Master", label: "Master" }, { value: "Doctoral", label: "Doctoral" }] }, { name: "status", label: "Status", type: "select", options: [{ value: "active", label: "Aktif" }, { value: "inactive", label: "Nonaktif" }] }]} onSubmit={async (values) => { const university = universities.find((item) => item.name === values.university); if (!university) throw new Error("Pilih universitas yang tersedia."); if (editing) { await updateFacultyMajor(editing.id, { name: values.name, universityId: university.id, faculty: values.faculty, degree: values.degree, academicYear: values.academicYear?.trim() || null, currency: values.currency as "TRY" | "USD", semesterFee: values.semesterFee ? Number(values.semesterFee.replace(/\./g, "")) : null, status: values.status as "active" | "inactive" }); } else { await createFacultyMajor({ name: values.name, universityId: university.id, faculty: values.faculty, degree: values.degree, academicYear: values.academicYear?.trim() || null, currency: values.currency as "TRY" | "USD", semesterFee: values.semesterFee ? Number(values.semesterFee.replace(/\./g, "")) : null, status: values.status as "active" | "inactive" }); } const result = await fetchFacultyMajors(); if (result.ok) setItems(result.data); setFormOpen(false); setEditing(null); toast({ title: editing ? "Data diperbarui" : "Data disimpan", description: `Fakultas dan jurusan berhasil ${editing ? "diperbarui" : "disimpan"} ke database.`, variant: "success" }); }} /><Dialog open={exportOpen} onClose={() => setExportOpen(false)} title="Pilih kampus untuk export" description="Ketik nama kampus untuk mencari, lalu pilih satu atau beberapa hasil." footer={<><Button variant="outline" onClick={() => setExportOpen(false)}>Batal</Button><Button onClick={downloadExport} disabled={selectedExportUniversities.length === 0}><Download className="h-4 w-4" />Export {selectedExportUniversities.length > 0 ? `(${selectedExportUniversities.length})` : ""}</Button></>}><div className="space-y-4"><div className="relative"><input autoFocus value={exportQuery} onChange={(event) => setExportQuery(event.target.value)} placeholder="Ketik nama kampus..." className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" />{exportQuery && <p className="mt-1.5 text-xs text-muted">{universities.filter((university) => university.name.toLowerCase().includes(exportQuery.toLowerCase())).length} kampus ditemukan</p>}</div><div className="max-h-80 space-y-2 overflow-y-auto pr-1">{universities.filter((university) => university.name.toLowerCase().includes(exportQuery.trim().toLowerCase())).map((university) => <label key={university.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary-300 hover:bg-background-alt"><input type="checkbox" checked={selectedExportUniversities.includes(university.name)} onChange={(event) => setSelectedExportUniversities((current) => event.target.checked ? [...current, university.name] : current.filter((name) => name !== university.name))} /><span className="min-w-0 flex-1 truncate text-sm text-foreground">{university.name}</span><span className="text-xs text-muted">{items.filter((item) => item.university === university.name).length} jurusan</span></label>)}{universities.filter((university) => university.name.toLowerCase().includes(exportQuery.trim().toLowerCase())).length === 0 && <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted">Kampus tidak ditemukan.</p>}</div>{selectedExportUniversities.length > 0 && <div className="flex flex-wrap gap-2 border-t border-border pt-3">{selectedExportUniversities.map((name) => <span key={name} className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700">{name}</span>)}</div>}</div></Dialog><Dialog open={importOpen} onClose={() => setImportOpen(false)} title="Validasi Import XLSX" description="Periksa data sebelum diimpor ke database." footer={<><Button variant="outline" onClick={() => setImportOpen(false)} disabled={importing}>Tutup</Button><Button onClick={processImport} disabled={Boolean(importError) || importRows.length === 0 || importing}>{importing ? "Memproses..." : "Proses Import"}</Button></>}><div className="space-y-4">{importError ? <div className="flex gap-2 rounded-lg bg-danger-50 px-3 py-2 text-sm text-danger-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><p>{importError}</p></div> : <div className="flex gap-2 rounded-lg bg-success-50 px-3 py-2 text-sm text-success-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /><p>Semua data valid dan siap diproses.</p></div>}<div className="max-h-64 overflow-y-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-background-alt text-xs text-muted"><tr><th className="px-3 py-2">Baris</th><th className="px-3 py-2">Nama</th><th className="px-3 py-2">Status</th></tr></thead><tbody>{importRows.map((row, index) => <tr key={index} className="border-t border-border"><td className="px-3 py-2">{index + 2}</td><td className="px-3 py-2">{String(row.name)}</td><td className="px-3 py-2">{row._valid ? <span className="text-success-700">Valid</span> : <span className="text-danger-700">Tidak valid</span>}</td></tr>)}</tbody></table></div></div></Dialog></div>;
}
