import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { fetchStudentApplication } from "../actions";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { StatusTimeline } from "@/components/shared/status-timeline";

async function ApplicationData({ applicationId }: { applicationId: string }) {
  await connection();
  const result = await fetchStudentApplication(applicationId);
  if (!result.ok) return <Card><p className="text-sm text-muted">{result.message}</p></Card>;
  const app = result.data;
  const sentToUniversity = ["sent_to_university", "accepted"].includes(app.status);
  return <div className="space-y-6"><Link href="/portal/aplikasi" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke aplikasi</Link><PageHeader title="Detail Aplikasi" description={app.applicationNumber} /><div className="grid gap-6 lg:grid-cols-5"><Card className="lg:col-span-3"><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50"><GraduationCap className="h-6 w-6 text-primary-700" /></div><div><h2 className="font-semibold">{app.university}</h2><p className="mt-1 text-sm text-muted">{app.intake}</p><div className="mt-3"><StatusBadge status={app.status as "submitted"} /></div></div></div><div className="mt-7 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"><div><p className="text-xs text-muted">Nomor aplikasi</p><p className="mt-1 font-mono text-sm">{app.applicationNumber}</p></div><div><p className="text-xs text-muted">Tanggal pengajuan</p><p className="mt-1 text-sm">{new Date(app.submittedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}</p></div></div></Card><Card className="lg:col-span-2"><h2 className="font-semibold">Perjalanan aplikasi</h2><div className="mt-5"><StatusTimeline items={[{ label: "Aplikasi dikirim", date: new Date(app.submittedAt).toLocaleDateString("id-ID"), status: "completed" }, { label: "Review admin", date: app.status === "submitted" ? "Sedang diproses" : "Selesai", status: app.status === "submitted" ? "current" : "completed" }, { label: "Diproses ke universitas", status: sentToUniversity ? "completed" : "upcoming" }, { label: "Hasil seleksi", status: app.status === "accepted" ? "completed" : "upcoming" }]} /></div></Card></div><Card><h2 className="font-semibold">Jurusan yang dipilih</h2><ol className="mt-4 grid gap-3 sm:grid-cols-2">{app.majors.map((major, index) => <li key={major} className="rounded-lg border border-border px-3 py-2 text-sm"><span className="mr-2 font-semibold text-primary-700">#{index + 1}</span>{major}</li>)}</ol></Card><Card><h2 className="font-semibold">Instruksi berikutnya</h2><p className="mt-2 text-sm leading-6 text-muted">{app.status === "submitted" ? "Tim admissions sedang memeriksa aplikasi dan dokumenmu. Kami akan memberi tahu jika ada pembaruan." : "Pantau halaman ini untuk melihat pembaruan proses aplikasi."}</p></Card></div>;
}
async function ApplicationParams({ params }: { params: Promise<{ applicationId: string }> }) { const { applicationId } = await params; return <ApplicationData applicationId={applicationId} />; }
export default function ApplicationDetailPage({ params }: { params: Promise<{ applicationId: string }> }) { return <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-background-alt" />}><ApplicationParams params={params} /></Suspense>; }
