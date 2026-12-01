import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { fetchApplications } from "../actions";
import { ApplicationStatusEditor } from "./status-editor";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { StatusTimeline } from "@/components/shared/status-timeline";
async function AdminApplicationContent({ applicationId }: { applicationId: string }) {
  await connection();
  const result = await fetchApplications();
  const app = result.ok ? result.data.find((item) => item.id === applicationId || item.applicationNumber === applicationId) : null;
  if (!app) return <Card><p className="text-sm text-muted">{result.ok ? "Aplikasi tidak ditemukan." : result.message}</p></Card>;
  return <div className="space-y-6"><Link href="/admin/aplikasi" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke aplikasi</Link><PageHeader title="Detail Aplikasi" description={app.id} /><div className="grid gap-6 lg:grid-cols-5"><Card className="lg:col-span-3"><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50"><GraduationCap className="h-6 w-6 text-primary-700" /></div><div><h2 className="font-semibold">{app.university}</h2><p className="mt-1 text-sm text-muted">{app.student} · {app.majors || "-"}</p><div className="mt-3"><StatusBadge status={app.status} /></div></div></div><div className="mt-7 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"><div><p className="text-xs text-muted">Tanggal pengajuan</p><p className="mt-1 text-sm">{app.submittedAt}</p></div><div><p className="text-xs text-muted">Referensi internal</p><p className="mt-1 font-mono text-sm">{app.id}</p></div></div></Card><Card className="lg:col-span-2"><h2 className="font-semibold">Timeline aplikasi</h2><div className="mt-5"><StatusTimeline items={[{ label: "Aplikasi dibuat", date: app.submittedAt, status: "completed" }, { label: "Sedang direview", date: app.status === "under_review" ? "Berjalan" : app.status === "submitted" ? "Menunggu" : "Selesai", status: app.status === "under_review" ? "current" : app.status === "submitted" ? "upcoming" : "completed" }, { label: "Dikirim ke universitas", status: ["sent_to_university", "accepted"].includes(app.status) ? "completed" : "upcoming" }, { label: "Hasil seleksi", status: app.status === "accepted" ? "completed" : "upcoming" }]} /><ApplicationStatusEditor applicationId={app.id} currentStatus={app.status} /></div></Card></div></div>;
}

async function AdminApplicationParams({ params }: { params: Promise<{ applicationId: string }> }) {
  const { applicationId } = await params;
  return <AdminApplicationContent applicationId={applicationId} />;
}

export default function AdminApplicationDetailPage({ params }: { params: Promise<{ applicationId: string }> }) {
  return <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-background-alt" />}><AdminApplicationParams params={params} /></Suspense>;
}
