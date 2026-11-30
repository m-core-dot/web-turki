import { Suspense } from "react";
import { fetchIntakes } from "@/app/(admin)/admin/intake/actions";
import Link from "next/link";
import { ArrowLeft, BookOpen, CalendarDays, GraduationCap, MapPin, Megaphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { MajorPicker } from "./major-picker";

async function IntakeContent({ intakeId }: { intakeId: string }) {
  const result = await fetchIntakes();
  const intake = result.ok ? result.data.find((item) => item.id === intakeId) : undefined;
  if (!intake) return <Card><p className="text-sm text-muted">Intake tidak ditemukan.</p></Card>;
  return <div className="space-y-6"><Link href="/portal/universitas" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"><ArrowLeft className="h-4 w-4" />Kembali ke universitas</Link><PageHeader title={intake.university} description={`${intake.name === "Belum ditentukan" ? "Primer" : intake.name} · Intake pendaftaran mahasiswa internasional`} /><div className="grid gap-6 lg:grid-cols-3"><Card className="lg:col-span-2"><div className="flex items-start gap-4"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50"><GraduationCap className="h-7 w-7 text-primary-700" /></div><div><h2 className="text-lg font-semibold">{intake.university}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4" />{intake.city}, Turki</p></div></div><div className="mt-7 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"><div className="flex gap-2 text-sm"><CalendarDays className="h-4 w-4 text-primary-700" /><span><span className="block text-xs text-muted">Periode pendaftaran</span>{intake.openDate && intake.closeDate ? `${intake.openDate} – ${intake.closeDate}` : "Akan diumumkan"}</span></div><div className="flex gap-2 text-sm"><BookOpen className="h-4 w-4 text-primary-700" /><span><span className="block text-xs text-muted">Jurusan tersedia</span>{intake.majors} program studi</span></div></div><div className="mt-5 flex gap-3 rounded-xl bg-primary-50 p-4"><Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-primary-700" /><div><p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Pengumuman</p><p className="mt-1 text-sm leading-6 text-foreground">{intake.announcement || "Belum ada pengumuman untuk intake ini."}</p></div></div></Card><Card><p className="text-sm text-muted">Status intake</p><Badge variant={intake.status === "open" ? "success" : "info"} dot className="mt-2">{intake.status === "open" ? "Sedang dibuka" : intake.status === "closed" ? "Ditutup" : "Akan diumumkan"}</Badge><p className="mt-5 text-sm leading-6 text-muted">{intake.status === "open" ? "Kamu dapat mengajukan aplikasi selama periode ini masih dibuka." : "Informasi pendaftaran akan diperbarui oleh admin."}</p></Card></div><MajorPicker universityId={intake.universityId} university={intake.university} intakeName={intake.name} /></div>;
}

export default async function IntakeDetailPage({ params }: { params: Promise<{ intakeId: string }> }) { const { intakeId } = await params; return <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-background-alt" />}><IntakeContent intakeId={intakeId} /></Suspense>; }
