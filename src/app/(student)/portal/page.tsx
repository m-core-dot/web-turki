import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight, CheckCircle2, Clock3, FileText, GraduationCap } from "lucide-react";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";
import { StatusTimeline } from "@/components/shared/status-timeline";

const TOTAL_REQUIRED_DOCS = 6;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

function isBiodataComplete(reg: {
  full_name: string | null;
  email: string | null;
  nik: string | null;
  birth_place: string | null;
  birth_date: string | null;
  gender: string | null;
  whatsapp_phone: string | null;
  father_name: string | null;
  mother_name: string | null;
  address: string | null;
  village: string | null;
  district: string | null;
  regency: string | null;
  province: string | null;
}) {
  const required = [
    reg.full_name,
    reg.email,
    reg.nik,
    reg.birth_place,
    reg.birth_date,
    reg.gender,
    reg.whatsapp_phone,
    reg.father_name,
    reg.mother_name,
    reg.address,
    reg.village,
    reg.district,
    reg.regency,
    reg.province,
  ];
  return required.every((value) => typeof value === "string" && value.trim().length > 0);
}

function statusMeta(status: string) {
  if (status === "approved") {
    return {
      label: "Registrasi disetujui",
      badgeClass: "bg-[var(--success-50)] text-[var(--success)]",
    };
  }
  if (status === "needs_revision") {
    return {
      label: "Perlu revisi",
      badgeClass: "bg-[var(--accent-50)] text-[var(--accent-700)]",
    };
  }
  if (status === "rejected") {
    return {
      label: "Registrasi ditolak",
      badgeClass: "bg-[var(--danger-50)] text-[var(--mahogany)]",
    };
  }
  return {
    label: "Menunggu review",
    badgeClass: "bg-[var(--primary-100)] text-[var(--primary-hover)]",
  };
}

function applicationBadgeMeta(status: string) {
  if (status === "accepted") {
    return { label: "Diterima", className: "bg-[var(--success-50)] text-[var(--success)]" };
  }
  if (status === "rejected") {
    return { label: "Tidak lolos", className: "bg-[var(--danger-50)] text-[var(--mahogany)]" };
  }
  if (status === "sent_to_university") {
    return { label: "Dikirim ke universitas", className: "bg-[var(--primary-100)] text-[var(--primary-hover)]" };
  }
  if (status === "under_review") {
    return { label: "Sedang direview", className: "bg-[var(--accent-50)] text-[var(--accent-700)]" };
  }
  return { label: "Diajukan", className: "bg-[var(--primary-100)] text-[var(--primary-hover)]" };
}

async function StudentDashboardContent() {
  await connection();
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const admin = getSupabaseAdminClient();

  const { data: registration } = user
    ? await admin
        .from("registrations")
        .select(
          "full_name, email, nik, birth_place, birth_date, gender, whatsapp_phone, father_name, mother_name, address, village, district, regency, province, registration_number, status, submitted_at"
        )
        .eq("auth_user_id", user.id)
        .maybeSingle()
    : { data: null };

  if (!user || !registration) {
    return (
      <div className="mtas-portal-card mx-auto max-w-xl p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--ink)]">Portal peserta</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Silakan masuk menggunakan akun peserta yang telah disetujui untuk melihat data portal.
        </p>
        <Link href="/login/peserta" className="mtas-portal-btn mt-5">
          Masuk ke portal
        </Link>
      </div>
    );
  }

  const [{ data: documentRows }, { data: applicationRows }] = await Promise.all([
    admin
      .from("participant_documents")
      .select("status, file_name")
      .eq("registration_number", registration.registration_number),
    admin
      .from("university_applications")
      .select("id, application_number, status, submitted_at, reviewed_at, intakes(name, announcement, universities(name))")
      .eq("registration_number", registration.registration_number)
      .order("submitted_at", { ascending: false }),
  ]);

  const docs = documentRows ?? [];
  const uploadedDocsCount = docs.filter((doc) => Boolean(doc.file_name)).length;
  const approvedDocsCount = docs.filter((doc) => doc.status === "approved").length;
  const revisionDocsCount = docs.filter((doc) => doc.status === "revision" || doc.status === "rejected").length;
  const docsDone = Math.min(uploadedDocsCount, TOTAL_REQUIRED_DOCS);
  const docsPct = Math.round((docsDone / TOTAL_REQUIRED_DOCS) * 100);

  const applications = (applicationRows ?? []).map((item) => {
    const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes;
    const university = intake?.universities
      ? Array.isArray(intake.universities)
        ? intake.universities[0]
        : intake.universities
      : null;
    const intakeName = intake?.name && intake.name !== "Belum ditentukan" ? intake.name : "Primer";
    return {
      id: item.id,
      applicationNumber: item.application_number || item.id,
      university: university?.name ?? "Universitas",
      intake: intakeName,
      announcement: intake?.announcement ? String(intake.announcement) : "Akan diumumkan",
      status: item.status,
      submittedAt: item.submitted_at,
      reviewedAt: item.reviewed_at,
    };
  });

  const appsTotal = applications.length;
  const hasAccepted = applications.some((app) => app.status === "accepted");
  const hasRejectedAll = appsTotal > 0 && applications.every((app) => app.status === "rejected");
  const latestAppDate = applications[0]?.submittedAt ? formatDate(applications[0].submittedAt) : undefined;

  const meta = statusMeta(registration.status);
  const firstName = registration.full_name.split(" ")[0] || registration.full_name;
  const biodataComplete = isBiodataComplete(registration);
  const registrationApproved = registration.status === "approved";

  const timelineItems: Array<{
    label: string;
    date?: string;
    description?: string;
    status: "completed" | "current" | "upcoming";
  }> = [
    {
      label: `1. ${meta.label}`,
      date: formatDate(registration.submitted_at),
      status: registrationApproved ? "completed" : "current",
    },
    {
      label: "2. Kelengkapan biodata",
      description: !registrationApproved
        ? "Menunggu persetujuan registrasi"
        : biodataComplete
          ? "Data diri, keluarga, dan alamat sudah lengkap"
          : "Lengkapi data biodata yang masih kosong",
      status: !registrationApproved ? "upcoming" : biodataComplete ? "completed" : "current",
    },
    {
      label: "3. Dokumen persyaratan",
      description:
        approvedDocsCount >= TOTAL_REQUIRED_DOCS
          ? "Semua 6 dokumen telah diverifikasi"
          : revisionDocsCount > 0
            ? "Ada dokumen yang perlu diperbaiki"
            : docsDone >= TOTAL_REQUIRED_DOCS
              ? "6/6 dokumen diunggah · Menunggu verifikasi admin"
              : docsDone > 0
                ? `${docsDone}/6 dokumen diunggah`
                : "Unggah 6 dokumen persyaratan",
      status:
        approvedDocsCount >= TOTAL_REQUIRED_DOCS
          ? "completed"
          : (registrationApproved && biodataComplete) || docsDone > 0
            ? "current"
            : "upcoming",
    },
    {
      label: "4. Aplikasi & pengumuman universitas",
      date: latestAppDate,
      description:
        appsTotal > 0
          ? hasAccepted
            ? "Selamat! Kamu sudah dinyatakan diterima di salah satu kampus"
            : hasRejectedAll
              ? "Belum lolos pada pilihan sebelumnya · Kamu bisa mendaftar ke kampus lain"
              : `Memantau ${appsTotal} aplikasi universitas`
          : "Pilih universitas dan jurusan tujuanmu",
      status: hasAccepted
        ? "completed"
        : appsTotal > 0 || (registrationApproved && biodataComplete && docsDone >= TOTAL_REQUIRED_DOCS)
          ? "current"
          : "upcoming",
    },
  ];

  const heroCta =
    registration.status === "needs_revision"
      ? { label: "Perbaiki data", href: "/portal/biodata" }
      : !biodataComplete
        ? { label: "Lengkapi biodata", href: "/portal/biodata" }
        : docsDone < TOTAL_REQUIRED_DOCS
          ? { label: "Lengkapi dokumen", href: "/portal/dokumen" }
          : { label: "Pilih universitas", href: "/portal/universitas" };

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-[var(--primary-100)] px-3 py-1 text-xs font-semibold text-[var(--primary-hover)]">
          {registration.registration_number}
        </span>
        <h1 className="mtas-portal-heading text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          Halo, <em>{firstName}</em>
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Pantau status pendaftaran dan lengkapi tahapan kuliahmu di Turki.
        </p>
      </section>

      <section className="mtas-portal-hero p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}>
              {registration.status === "approved" ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {meta.label}
            </span>
            <h2 className="text-lg font-bold text-[var(--ink)] sm:text-xl">
              {registration.full_name}
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Registrasi diajukan pada {formatDate(registration.submitted_at)}.
            </p>
          </div>
          <Link href={heroCta.href} className="mtas-portal-btn w-full sm:w-auto">
            {heroCta.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="mtas-portal-card flex flex-col justify-between gap-4 p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--primary-50)] text-[var(--primary)]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-[var(--ink)]">Dokumen persyaratan</h2>
              </div>
              <span className="text-sm font-bold text-[var(--primary-hover)]">
                {docsDone}/{TOTAL_REQUIRED_DOCS}
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--primary-100)]"
              role="progressbar"
              aria-valuenow={docsPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres unggah dokumen"
            >
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all"
                style={{ width: `${docsPct}%` }}
              />
            </div>
            <p className="text-sm text-[var(--muted)]">
              {docsDone === TOTAL_REQUIRED_DOCS
                ? "Semua dokumen utama sudah diunggah."
                : `${TOTAL_REQUIRED_DOCS - docsDone} dokumen lagi perlu diunggah.`}
            </p>
          </div>
          <Link
            href="/portal/dokumen"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            Kelola dokumen
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mtas-portal-card flex flex-col justify-between gap-4 p-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--accent-50)] text-[var(--accent-700)]">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-[var(--ink)]">Aplikasi universitas</h2>
              </div>
              <span className="text-sm font-bold text-[var(--ink)]">{appsTotal}</span>
            </div>
            <p className="text-sm text-[var(--muted)]">
              {appsTotal > 0
                ? `Kamu memiliki ${appsTotal} aplikasi universitas yang sedang berjalan.`
                : "Belum ada aplikasi universitas. Jelajahi kampus tujuanmu di Turki."}
            </p>
          </div>
          <Link
            href={appsTotal > 0 ? "/portal/aplikasi" : "/portal/universitas"}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            {appsTotal > 0 ? "Lihat aplikasi" : "Pilih universitas"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mtas-portal-card p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--ink)]">Status pendaftaran</h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Nomor registrasi {registration.registration_number}
          </p>
        </div>
        <StatusTimeline items={timelineItems} />

        {appsTotal > 0 && (
          <div className="mt-2 space-y-2.5 border-t border-[var(--line)] pt-4">
            <p className="text-xs font-semibold text-[var(--muted)]">
              Status per kampus ({appsTotal})
            </p>
            <div className="space-y-2.5">
              {applications.map((app) => {
                const badge = applicationBadgeMeta(app.status);
                return (
                  <div
                    key={app.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--line)] bg-[var(--primary-50)]/45 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-[var(--ink)]">{app.university}</p>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--muted)]">
                        {app.intake} · Pengumuman: {app.announcement}
                      </p>
                    </div>
                    <Link
                      href={`/portal/aplikasi/${app.applicationNumber}`}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
                    >
                      Detail
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
            {!hasAccepted && (
              <div className="flex flex-col gap-2 rounded-xl bg-[var(--primary-50)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--muted)]">
                  Masih ada kesempatan mendaftar ke kampus lain.
                </p>
                <Link
                  href="/portal/universitas"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
                >
                  Pilih universitas
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-[var(--primary-50)]" />}>
      <StudentDashboardContent />
    </Suspense>
  );
}
