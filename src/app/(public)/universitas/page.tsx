import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { fetchUniversities } from "@/app/(admin)/admin/universitas/actions";
import { UniversitySearch } from "./university-search";

async function PublicUniversitiesContent() {
  const result = await fetchUniversities();
  const universities = result.ok ? result.data.filter((item) => item.status === "active") : [];
  return <>{!result.ok && <p className="mt-8 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">Data universitas belum dapat dimuat.</p>}{result.ok && universities.length === 0 ? <Card className="mt-10"><p className="py-8 text-center text-sm text-muted">Belum ada universitas mitra yang tersedia.</p></Card> : <UniversitySearch universities={universities} />}</>;
}

export default function PublicUniversitiesPage() {
  return <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><PageHeader title="Universitas Mitra" description="Temukan pilihan universitas dan program yang sesuai dengan rencana studimu." /><Suspense fallback={<div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3"><Card><div className="h-40 animate-pulse rounded-lg bg-background-alt" /></Card><Card><div className="h-40 animate-pulse rounded-lg bg-background-alt" /></Card><Card><div className="h-40 animate-pulse rounded-lg bg-background-alt" /></Card></div>}><PublicUniversitiesContent /></Suspense></div>;
}
