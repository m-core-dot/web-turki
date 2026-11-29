import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

type MajorRow = { id: string; name: string; degree: string; faculty: string; university: string; city: string };

async function fetchPublicMajors(): Promise<{ ok: true; data: MajorRow[] } | { ok: false; message: string; data: MajorRow[] }> {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.from("majors").select("id, name, degree, faculties(name, universities(name, city))").eq("status", "active").order("name");
  if (error) return { ok: false, message: error.message, data: [] };
  const majors = (data ?? []).flatMap((item) => {
    const faculty = Array.isArray(item.faculties) ? item.faculties[0] : item.faculties;
    const university = faculty && (Array.isArray(faculty.universities) ? faculty.universities[0] : faculty.universities);
    return faculty && university ? [{ id: item.id, name: item.name, degree: item.degree, faculty: faculty.name, university: university.name, city: university.city }] : [];
  });
  return { ok: true, data: majors };
}

export default async function PublicMajorsPage() {
  const result = await fetchPublicMajors();
  return <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"><PageHeader title="Jurusan Universitas" description="Jelajahi jurusan yang tersedia dari seluruh universitas mitra." />{!result.ok && <p className="mt-8 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">Data jurusan belum dapat dimuat.</p>}{result.ok && result.data.length === 0 ? <Card className="mt-10"><p className="py-8 text-center text-sm text-muted">Belum ada jurusan aktif yang tersedia.</p></Card> : <div className="mt-10 overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-border bg-background-alt/50"><th className="px-5 py-3 font-medium text-muted">Jurusan</th><th className="px-5 py-3 font-medium text-muted">Jenjang</th><th className="px-5 py-3 font-medium text-muted">Fakultas</th><th className="px-5 py-3 font-medium text-muted">Universitas</th><th className="px-5 py-3 font-medium text-muted">Kota</th></tr></thead><tbody className="divide-y divide-border">{result.data.map((major) => <tr key={major.id} className="hover:bg-background-alt/30"><td className="px-5 py-3.5 font-medium">{major.name}</td><td className="px-5 py-3.5 text-muted">{major.degree}</td><td className="px-5 py-3.5 text-muted">{major.faculty}</td><td className="px-5 py-3.5 text-muted">{major.university}</td><td className="px-5 py-3.5 text-muted">{major.city}, Turki</td></tr>)}</tbody></table></div>}</div>;
}
