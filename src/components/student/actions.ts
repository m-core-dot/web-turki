"use server";

import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

export type StudentNotificationItem = {
  id: string;
  kind: "document" | "bill" | "intake" | "application" | "log";
  title: string;
  description: string;
  href: string;
  createdAt: string;
  urgent?: boolean;
};

const appStatusLabel: Record<string, string> = {
  submitted: "Diajukan",
  under_review: "Sedang direview",
  sent_to_university: "Dikirim ke universitas",
  accepted: "Diterima",
  rejected: "Tidak lolos",
};

export async function fetchStudentNotifications() {
  const server = await getSupabaseServerClient();
  const {
    data: { user },
  } = await server.auth.getUser();
  if (!user) return { ok: false as const, items: [] as StudentNotificationItem[] };

  const admin = getSupabaseAdminClient();
  const { data: registration } = await admin
    .from("registrations")
    .select("registration_number")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!registration?.registration_number) {
    return { ok: true as const, items: [] as StudentNotificationItem[] };
  }

  const regNumber = registration.registration_number;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [
    { data: docs },
    { data: bills },
    { data: apps },
    { data: intakes },
    { data: logs },
  ] = await Promise.all([
    admin
      .from("participant_documents")
      .select("id, document_type, status, revision_note, updated_at")
      .eq("registration_number", regNumber)
      .in("status", ["revision", "rejected"])
      .order("updated_at", { ascending: false })
      .limit(5),
    admin
      .from("participant_bills")
      .select("id, bill_number, title, total_amount, status, updated_at")
      .eq("registration_number", regNumber)
      .in("status", ["unpaid", "rejected"])
      .order("updated_at", { ascending: false })
      .limit(5),
    admin
      .from("university_applications")
      .select("id, application_number, status, accepted_major, reviewed_at, submitted_at, intakes(name, universities(name))")
      .eq("registration_number", regNumber)
      .order("submitted_at", { ascending: false })
      .limit(5),
    admin
      .from("intakes")
      .select("id, code, name, open_date, close_date, created_at, universities(name)")
      .lte("open_date", todayIso)
      .or(`close_date.is.null,close_date.gte.${todayIso}`)
      .order("open_date", { ascending: false })
      .limit(5),
    admin
      .from("notification_logs")
      .select("id, template, created_at")
      .eq("registration_number", regNumber)
      .eq("status", "sent")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const items: StudentNotificationItem[] = [];

  for (const doc of docs ?? []) {
    items.push({
      id: `doc-${doc.id}`,
      kind: "document",
      title:
        doc.status === "rejected"
          ? `Dokumen ${doc.document_type} ditolak`
          : `Revisi dokumen ${doc.document_type}`,
      description: doc.revision_note?.trim() || "Silakan unggah ulang dokumen yang sesuai.",
      href: "/portal/dokumen",
      createdAt: doc.updated_at || new Date().toISOString(),
      urgent: true,
    });
  }

  for (const bill of bills ?? []) {
    const amountLabel = `Rp ${Number(bill.total_amount ?? 0).toLocaleString("id-ID")}`;
    items.push({
      id: `bill-${bill.id}`,
      kind: "bill",
      title:
        bill.status === "rejected"
          ? `Bukti bayar ${bill.bill_number} ditolak`
          : `Tagihan ${bill.bill_number} belum dibayar`,
      description: `${bill.title} · ${amountLabel}`,
      href: "/portal/pembayaran",
      createdAt: bill.updated_at || new Date().toISOString(),
      urgent: true,
    });
  }

  for (const app of apps ?? []) {
    const intake = Array.isArray(app.intakes) ? app.intakes[0] : app.intakes;
    const university = intake?.universities
      ? Array.isArray(intake.universities)
        ? intake.universities[0]
        : intake.universities
      : null;
    const univName = university?.name ?? "Universitas";
    const statusText = appStatusLabel[app.status] ?? app.status;
    items.push({
      id: `app-${app.id}`,
      kind: "application",
      title: `${univName}: ${statusText}`,
      description:
        app.status === "accepted" && app.accepted_major
          ? `Diterima pada jurusan ${app.accepted_major}`
          : `Aplikasi ${app.application_number || app.id}`,
      href: `/portal/aplikasi/${app.application_number || app.id}`,
      createdAt: app.reviewed_at || app.submitted_at || new Date().toISOString(),
      urgent: app.status === "accepted",
    });
  }

  for (const intake of intakes ?? []) {
    const university = Array.isArray(intake.universities)
      ? intake.universities[0]
      : intake.universities;
    const univName = university?.name ?? "Universitas Mitra";
    const periodLabel = intake.name && intake.name !== "Belum ditentukan" ? intake.name : "Primer";
    items.push({
      id: `intake-${intake.id}`,
      kind: "intake",
      title: `Intake dibuka: ${univName}`,
      description: `${periodLabel}${intake.close_date ? ` · Tutup ${new Date(intake.close_date).toLocaleDateString("id-ID")}` : ""}`,
      href: `/portal/universitas/${intake.code || intake.id}`,
      createdAt: intake.open_date || intake.created_at || new Date().toISOString(),
    });
  }

  const seenLogTemplates = new Set<string>();
  const redundantAppTemplates = new Set(
    (apps ?? []).map((app) =>
      app.status === "accepted"
        ? "Aplikasi diterima"
        : app.status === "rejected"
          ? "Aplikasi ditolak"
          : app.status === "sent_to_university"
            ? "Aplikasi dikirim ke universitas"
            : app.status === "under_review"
              ? "Aplikasi sedang direview"
              : "Aplikasi diajukan"
    )
  );

  for (const log of logs ?? []) {
    const template = log.template || "Notifikasi WhatsApp terkirim";
    if (seenLogTemplates.has(template) || redundantAppTemplates.has(template)) continue;
    seenLogTemplates.add(template);
    items.push({
      id: `log-${log.id}`,
      kind: "log",
      title: template,
      description: "Informasi terbaru dikirim ke WhatsApp Anda.",
      href: "/portal",
      createdAt: log.created_at || new Date().toISOString(),
    });
  }

  items.sort((a, b) => {
    if (Boolean(a.urgent) !== Boolean(b.urgent)) return a.urgent ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return { ok: true as const, items: items.slice(0, 15) };
}
