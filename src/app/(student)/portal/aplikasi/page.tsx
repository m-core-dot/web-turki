import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { fetchStudentApplications } from "./actions";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";

async function ApplicationsData() {
  await connection();
  const result = await fetchStudentApplications();
  return <div className="space-y-6"><PageHeader title="Aplikasi Saya" description="Pantau status aplikasi universitas yang kamu ajukan." />{!result.ok ? <p className="rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-700">{result.message}</p> : result.data.length === 0 ? <Card><p className="py-10 text-center text-sm text-muted">Belum ada aplikasi universitas yang dikirim.</p></Card> : <div className="space-y-4">{result.data.map((app) => <Card key={app.id}><div className="flex flex-col gap-4 sm:flex-row sm:items-center"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50"><GraduationCap className="h-5 w-5 text-primary-700" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{app.university}</h2><StatusBadge status={app.status as "submitted"} /></div><p className="mt-1 text-sm text-muted">{app.majors.join(", ")} · {app.applicationNumber}</p><p className="mt-2 text-xs text-muted">Dikirim pada {new Date(app.submittedAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</p></div><Link href={`/portal/aplikasi/${app.applicationNumber}`} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-background-alt">Detail <ArrowRight className="h-4 w-4" /></Link></div></Card>)}</div>}</div>;
}
export default function StudentAplikasiPage() { return <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-background-alt" />}><ApplicationsData /></Suspense>; }
