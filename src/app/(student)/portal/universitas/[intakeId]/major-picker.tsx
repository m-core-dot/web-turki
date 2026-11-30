"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Major = { id: string; name: string; degree: string | null; faculty: string };
export function MajorPicker({ universityId, university, intakeName }: { universityId: string; university: string; intakeName: string }) {
  const [majors, setMajors] = useState<Major[]>([]); const [selected, setSelected] = useState<Major | null>(null); const [loading, setLoading] = useState(true);
  useEffect(() => { const load = async () => { const supabase = getSupabaseBrowserClient(); const { data } = await supabase.from("majors").select("id, name, degree, faculties!inner(name, university_id)").eq("status", "active").eq("faculties.university_id", universityId).order("name"); const rows = (data ?? []).map((item) => { const faculty = Array.isArray(item.faculties) ? item.faculties[0] : item.faculties; return { id: item.id, name: item.name, degree: item.degree, faculty: faculty?.name ?? "" }; }); setMajors(rows); setLoading(false); }; void load(); }, [universityId]);
  return <Card><div className="flex items-center justify-between"><div><h2 className="font-semibold">Pilih jurusan</h2><p className="mt-1 text-sm text-muted">Pilih program yang ingin kamu ajukan.</p></div><Badge variant="info">{loading ? "..." : majors.length} tersedia</Badge></div>{!loading && majors.length === 0 ? <p className="mt-5 rounded-xl bg-background-alt p-5 text-center text-sm text-muted">Belum ada jurusan aktif untuk universitas ini.</p> : <div className="mt-5 grid gap-3 sm:grid-cols-2">{majors.map((major) => <button key={major.id} onClick={() => setSelected(major)} className="flex items-center justify-between rounded-xl border border-border p-4 text-left transition-colors hover:border-primary-300 hover:bg-primary-50"><span><span className="block text-sm font-medium">{major.name}</span><span className="mt-1 block text-xs text-muted">{major.faculty}{major.degree ? ` · ${major.degree}` : ""}</span></span><ArrowRight className="h-4 w-4 text-muted" /></button>)}</div>}<Dialog open={selected !== null} onClose={() => setSelected(null)} title="Konfirmasi pilihan jurusan" description="Pastikan pilihanmu sudah sesuai." footer={<><Button variant="outline" onClick={() => setSelected(null)}>Batal</Button><Button onClick={() => { setSelected(null); toast({ title: "Jurusan ditambahkan", description: "Lanjutkan ke halaman aplikasi untuk mengirim.", variant: "success" }); }}>Lanjutkan <ArrowRight className="h-4 w-4" /></Button></>}><div className="flex items-center gap-3 rounded-xl bg-primary-50 p-4"><CheckCircle2 className="h-5 w-5 text-primary-700" /><div><p className="text-sm font-medium">{selected?.name}</p><p className="mt-1 text-xs text-muted">{university} · {intakeName}</p></div></div></Dialog></Card>;
}
