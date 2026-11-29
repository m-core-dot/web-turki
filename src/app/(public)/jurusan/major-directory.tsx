"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";

type MajorRow = { id: string; name: string; degree: string; faculty: string; university: string; city: string };

export function MajorDirectory({ majors, universities }: { majors: MajorRow[]; universities: string[] }) {
  const [query, setQuery] = useState("");
  const [university, setUniversity] = useState("");
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    const universityTerm = university.trim().toLocaleLowerCase();
    return majors.filter((major) => (!universityTerm || major.university.toLocaleLowerCase().includes(universityTerm)) && (!term || `${major.name} ${major.faculty} ${major.university} ${major.city} ${major.degree}`.toLocaleLowerCase().includes(term)));
  }, [majors, query, university]);

  return <div className="mt-8 space-y-6"><div className="flex flex-col gap-3 md:flex-row"><div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari jurusan, fakultas, universitas, atau kota..." aria-label="Cari jurusan" className="h-11 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" /></div><input value={university} onChange={(event) => setUniversity(event.target.value)} list="major-universities" placeholder="Semua universitas" aria-label="Filter universitas" className="h-11 rounded-lg border border-border bg-white px-3 text-sm text-foreground placeholder:text-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" /><datalist id="major-universities">{universities.map((item) => <option key={item} value={item} />)}</datalist></div>{filtered.length === 0 ? <Card><p className="py-8 text-center text-sm text-muted">Jurusan tidak ditemukan.</p></Card> : <div className="overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-border bg-background-alt/50"><th className="px-5 py-3 font-medium text-muted">Jurusan</th><th className="px-5 py-3 font-medium text-muted">Jenjang</th><th className="px-5 py-3 font-medium text-muted">Fakultas</th><th className="px-5 py-3 font-medium text-muted">Universitas</th><th className="px-5 py-3 font-medium text-muted">Kota</th></tr></thead><tbody className="divide-y divide-border">{filtered.map((major) => <tr key={major.id} className="hover:bg-background-alt/30"><td className="px-5 py-3.5 font-medium">{major.name}</td><td className="px-5 py-3.5 text-muted">{major.degree}</td><td className="px-5 py-3.5 text-muted">{major.faculty}</td><td className="px-5 py-3.5 text-muted">{major.university}</td><td className="px-5 py-3.5 text-muted">{major.city}, Turki</td></tr>)}</tbody></table></div>}</div>;
}
