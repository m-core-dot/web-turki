"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { University } from "@/app/(admin)/admin/universitas/actions";

export function UniversitySearch({ universities }: { universities: University[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return universities;
    return universities.filter((university) => `${university.name} ${university.city}`.toLocaleLowerCase().includes(normalized));
  }, [query, universities]);

  return <div className="mt-8 space-y-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="relative max-w-xl flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari universitas atau kota..." aria-label="Cari universitas atau kota" className="h-11 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" /></div><Link href="/jurusan" className="inline-flex h-11 items-center justify-center rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800">Cek Jurusan</Link></div>{filtered.length === 0 ? <Card><p className="py-8 text-center text-sm text-muted">Universitas tidak ditemukan.</p></Card> : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filtered.map((university) => <Link key={university.id} href={`/jurusan?university=${encodeURIComponent(university.name)}`} className="block"><Card className="group transition-all hover:-translate-y-1 hover:border-primary-200 hover:shadow-card"><div className="flex items-start justify-between"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-lg font-bold text-primary-700">{university.name.charAt(0)}</div><ArrowUpRight className="h-4 w-4 text-muted transition-colors group-hover:text-primary-700" /></div><h2 className="mt-5 font-semibold text-foreground">{university.name}</h2><p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4" />{university.city}, Turki</p><div className="mt-5 flex gap-2"><Badge variant="outline">{university.faculties} Fakultas</Badge><Badge variant="info">{university.intakes} Intake</Badge>  </div></Card></Link>)}</div>}</div>;
}
