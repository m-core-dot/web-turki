import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { fetchUniversities } from "@/app/(admin)/admin/universitas/actions";
import { UniversitySearch } from "./university-search";

async function PublicUniversitiesContent({ searchParams }: { searchParams: Promise<{ kota?: string }> }) {
  const result = await fetchUniversities();
  const universities = result.ok
    ? result.data.filter((item) => item.status === "active")
    : [];

  return (
    <>
      {universities.length === 0 ? (
        <div className="mtas-empty mtas-panel" role="status">
          <span className="mtas-empty-icon" aria-hidden="true">M</span>
          <h2>Belum ada universitas mitra</h2>
          <p>Data universitas yang tersedia akan muncul di halaman ini.</p>
        </div>
      ) : (
        <UniversitySearch universities={universities} initialCity={(await searchParams).kota ?? ""} />
      )}
    </>
  );
}

export default function PublicUniversitiesPage({ searchParams }: { searchParams: Promise<{ kota?: string }> }) {
  return (
    <div className="mtas-directory">
      <div className="wrap directory-wrap">
        <div className="directory-heading">
          <p className="eyebrow">Pilihan kampus di Turki</p>
          <h1>Universitas mitra</h1>
          <p className="directory-lead">
            Temukan pilihan universitas dan program yang sesuai dengan rencana studimu.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="directory-grid" aria-label="Memuat universitas">
              {[1, 2, 3].map((item) => (
                <Card key={item} className="directory-card skeleton-card">
                  <div className="skeleton-block" />
                </Card>
              ))}
            </div>
          }
        >
          <PublicUniversitiesContent searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
