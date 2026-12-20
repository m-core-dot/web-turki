"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Card } from "@/components/ui/card";

type MajorRow = { id: string; name: string; degree: string; faculty: string; university: string; city: string; semesterFee: number | null; currency: string; academicYear: string | null };

export function MajorDirectory({ majors, universities, initialUniversity, initialQuery }: { majors: MajorRow[]; universities: string[]; initialUniversity?: string; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [university, setUniversity] = useState(initialUniversity ?? "");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const filterRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!filterRef.current?.contains(event.target as Node)) setSuggestionsOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const universitySuggestions = useMemo(() => universities.filter((item) => item.toLocaleLowerCase().includes(university.trim().toLocaleLowerCase())), [universities, university]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    const universityTerm = university.trim().toLocaleLowerCase();
    return majors.filter((major) => (!universityTerm || major.university.toLocaleLowerCase().includes(universityTerm)) && (!term || `${major.name} ${major.faculty} ${major.university} ${major.city} ${major.degree}`.toLocaleLowerCase().includes(term)));
  }, [majors, query, university]);

  useEffect(() => {
    setPage(1);
  }, [query, university, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const formatFee = (fee: number | null, currency: string) => fee === null || fee === undefined ? "-" : `${fee.toLocaleString("id-ID")} ${currency}`;

  return <div className="mt-8 space-y-6"><div className="flex flex-col gap-3 md:flex-row"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari jurusan, fakultas, universitas, atau kota..." aria-label="Cari jurusan" className="h-11 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" /></div><div ref={filterRef} className="relative w-full md:w-72"><div className="relative"><input value={university} onFocus={() => setSuggestionsOpen(true)} onChange={(event) => { setUniversity(event.target.value); setSuggestionsOpen(true); }} placeholder="Semua universitas" aria-label="Filter universitas" className="h-11 w-full rounded-lg border border-border bg-white px-3 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" /><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /></div>{suggestionsOpen && <div className="absolute z-10 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-border bg-surface py-1 shadow-card">{universitySuggestions.length > 0 ? <>{<button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { setUniversity(""); setSuggestionsOpen(false); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-foreground hover:bg-background-alt"><span>Semua universitas</span>{!university && <Check className="h-4 w-4 text-primary-700" />}</button>}{universitySuggestions.map((item) => <button type="button" key={item} onMouseDown={(event) => event.preventDefault()} onClick={() => { setUniversity(item); setSuggestionsOpen(false); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-foreground hover:bg-background-alt"><span>{item}</span>{university === item && <Check className="h-4 w-4 text-primary-700" />}</button>)}</> : <p className="px-3 py-2 text-sm text-muted">Universitas tidak ditemukan.</p>}</div>}</div></div>{filtered.length === 0 ? <Card><p className="py-8 text-center text-sm text-muted">Jurusan tidak ditemukan.</p></Card>   : <>
         <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
           <p className="text-sm text-muted">Menampilkan {Math.min((page - 1) * pageSize + 1, filtered.length)}-{Math.min(page * pageSize, filtered.length)} dari {filtered.length} jurusan</p>
           <label className="flex items-center gap-2 text-sm text-muted">Tampilkan
             <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" aria-label="Jumlah data per halaman">
               <option value={50}>50</option><option value={100}>100</option><option value={200}>200</option>
             </select>
             data per halaman
           </label>
         </div>
         <div className="overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[1040px] text-left text-sm"><thead><tr className="border-b border-border bg-background-alt/50"><th className="px-5 py-3 font-medium text-muted">Jurusan</th><th className="px-5 py-3 font-medium text-muted">Jenjang</th><th className="px-5 py-3 font-medium text-muted">Fakultas</th><th className="px-5 py-3 font-medium text-muted">Universitas</th><th className="px-5 py-3 font-medium text-muted">Kota</th><th className="px-5 py-3 font-medium text-muted">Biaya/Semester</th><th className="px-5 py-3 font-medium text-muted">Tahun Akademik</th></tr></thead><tbody className="divide-y divide-border">{paginated.map((major) => <tr key={major.id} className="hover:bg-background-alt/30"><td className="px-5 py-3.5 font-medium">{major.name}</td><td className="px-5 py-3.5 text-muted">{major.degree}</td><td className="px-5 py-3.5 text-muted">{major.faculty}</td><td className="px-5 py-3.5 text-muted">{major.university}</td><td className="px-5 py-3.5 text-muted">{major.city}, Turki</td><td className="px-5 py-3.5 text-muted">{formatFee(major.semesterFee, major.currency)}</td><td className="px-5 py-3.5 text-muted">{major.academicYear || "-"}</td></tr>)}</tbody></table></div>
         {totalPages > 1 && <div className="flex items-center justify-center gap-3"><button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-border px-3 py-2 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-40">Sebelumnya</button><span className="text-sm text-muted">Halaman {page} dari {totalPages}</span><button type="button" disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-border px-3 py-2 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-40">Berikutnya</button></div>}
       </>}</div>;
}
