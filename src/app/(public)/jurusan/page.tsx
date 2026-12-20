import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { MajorDirectory } from "./major-directory";

type MajorRow = { id: string; name: string; degree: string; faculty: string; university: string; city: string; semesterFee: number | null; currency: string; academicYear: string | null };

async function fetchPublicMajors(): Promise<{ ok: true; data: MajorRow[] } | { ok: false; message: string; data: MajorRow[] }> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.from("majors").select("id, name, degree, semester_fee, currency, academic_year, faculties(name, universities(name, city))").eq("status", "active").order("name");
  if (error) return { ok: false, message: error.message, data: [] };
  const majors = (data ?? []).flatMap((item) => {
    const faculty = Array.isArray(item.faculties) ? item.faculties[0] : item.faculties;
    const university = faculty && (Array.isArray(faculty.universities) ? faculty.universities[0] : faculty.universities);
    return faculty && university ? [{ id: item.id, name: item.name, degree: item.degree, faculty: faculty.name, university: university.name, city: university.city, semesterFee: item.semester_fee, currency: item.currency ?? "TRY", academicYear: item.academic_year }] : [];
  });
  return { ok: true, data: majors };
}

async function PublicMajorsContent({ searchParams }: { searchParams: Promise<{ university?: string; jurusan?: string }> }) {
  const result = await fetchPublicMajors();
  const universities = [...new Set(result.data.map((major) => major.university))].sort();
  const params = await searchParams;
  const selectedUniversity = params.university ?? "";
  const initialQuery = params.jurusan ?? "";
  return <>{!result.ok && <p className="mt-8 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">Data jurusan belum dapat dimuat.</p>}{result.ok && result.data.length === 0 ? <Card className="mt-8"><p className="py-8 text-center text-sm text-muted">Belum ada jurusan aktif yang tersedia.</p></Card> : <MajorDirectory majors={result.data} universities={universities} initialUniversity={selectedUniversity} initialQuery={initialQuery} />}</>;
}

export default function PublicMajorsPage({ searchParams }: { searchParams: Promise<{ university?: string; jurusan?: string }> }) {
  return <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><PageHeader title="Jurusan Universitas" description="Jelajahi jurusan yang tersedia dari seluruh universitas mitra." /><Suspense fallback={<div className="mt-8 overflow-hidden rounded-xl border border-border bg-surface"><div className="h-12 animate-pulse bg-background-alt" /><div className="h-96 animate-pulse bg-background-alt/50" /></div>}><PublicMajorsContent searchParams={searchParams} /></Suspense></div>;
}
