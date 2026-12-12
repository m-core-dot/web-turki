"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { University } from "@/app/(admin)/admin/universitas/actions";

export function UniversitySearch({ universities }: { universities: University[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return universities;
    return universities.filter((university) => `${university.name} ${university.city}`.toLocaleLowerCase().includes(normalized));
  }, [query, universities]);

  return (
    <div className="directory-content">
      <div className="directory-toolbar">
        <div className="directory-search">
          <Search aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari universitas atau kota..."
            aria-label="Cari universitas atau kota"
            className="mtas-input"
          />
        </div>
        <Link href="/jurusan" className="btn ghost directory-action">
          Cek Universitas/Jurusan
        </Link>
      </div>
      {filtered.length === 0 ? (
        <div className="mtas-empty mtas-panel" role="status">
          <span className="mtas-empty-icon" aria-hidden="true">?</span>
          <h2>Universitas tidak ditemukan</h2>
          <p>Coba gunakan nama kota atau nama universitas yang berbeda.</p>
        </div>
      ) : (
        <div className="directory-grid">
          {filtered.map((university) => (
            <Link
              key={university.id}
              href={`/jurusan?university=${encodeURIComponent(university.name)}`}
              className="directory-link"
            >
              <article className="directory-card">
                <div className="directory-card-top">
                  <span className="directory-mark" aria-hidden="true">
                    {university.name.charAt(0)}
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </div>
                <h2>{university.name}</h2>
                <p className="directory-city">
                  <MapPin aria-hidden="true" />
                  {university.city}, Turki
                </p>
                <div className="directory-meta">
                  <Badge variant="outline">{university.faculties} Fakultas</Badge>
                  <Badge variant="info">{university.intakes} Intake</Badge>
                </div>
                <span className="directory-detail">Lihat detail</span>
              </article>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
