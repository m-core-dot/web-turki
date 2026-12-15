"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminApplication = { id: string; applicationNumber: string; registrationNumber: string; student: string; university: string; intake: string; majors: string; acceptedMajor: string | null; submittedAt: string; status: string };

export async function fetchApplications() {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.from("university_applications").select("id, application_number, registration_number, status, accepted_major, submitted_at, registrations(full_name), intakes(name, universities(name)), university_application_majors(preference_order, majors(name))").order("submitted_at", { ascending: false });
  if (error) return { ok: false as const, message: error.message, data: [] as AdminApplication[] };
  return { ok: true as const, data: (data ?? []).map((item) => { const registration = Array.isArray(item.registrations) ? item.registrations[0] : item.registrations; const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes; const university = intake?.universities && (Array.isArray(intake.universities) ? intake.universities[0] : intake.universities); const choices = (item.university_application_majors ?? []).sort((a, b) => a.preference_order - b.preference_order).map((choice) => { const major = Array.isArray(choice.majors) ? choice.majors[0] : choice.majors; return major?.name; }).filter(Boolean); return { id: item.id, applicationNumber: item.application_number, registrationNumber: item.registration_number, student: registration?.full_name ?? item.registration_number, university: university?.name ?? "-", intake: intake?.name ?? "-", majors: choices.join(", "), acceptedMajor: item.accepted_major ?? null, submittedAt: new Date(item.submitted_at).toLocaleDateString("id-ID"), status: item.status }; }) };
}

export async function updateApplicationStatus(
  id: string,
  status: "submitted" | "under_review" | "sent_to_university" | "accepted" | "rejected",
  acceptedMajor?: string
) {
  const cleanMajor = acceptedMajor?.trim();
  if (status === "accepted" && !cleanMajor) {
    return { error: "Jurusan diterima wajib diisi." };
  }

  const admin = getSupabaseAdminClient();
  const { data: application } = await admin
    .from("university_applications")
    .select("application_number, registration_number, status, registrations(full_name, whatsapp_phone), intakes(name, universities(name))")
    .eq("id", id)
    .maybeSingle();

  const { error } = await admin
    .from("university_applications")
    .update({
      status,
      accepted_major: status === "accepted" ? cleanMajor ?? null : null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { error: error.message };

  if (application && (application.status !== status || status === "accepted")) {
    const registration = Array.isArray(application.registrations)
      ? application.registrations[0]
      : application.registrations;
    const intake = Array.isArray(application.intakes)
      ? application.intakes[0]
      : application.intakes;
    const university = intake?.universities
      ? Array.isArray(intake.universities)
        ? intake.universities[0]
        : intake.universities
      : null;

    if (registration?.whatsapp_phone) {
      const { sendApplicationStatusWhatsApp } = await import("@/lib/omnichat");
      await sendApplicationStatusWhatsApp({
        phone: registration.whatsapp_phone,
        participantName: registration.full_name ?? application.registration_number,
        registrationNumber: application.registration_number,
        applicationNumber: application.application_number || id,
        university: university?.name ?? "Universitas",
        intake: intake?.name,
        status,
        acceptedMajor: cleanMajor,
      });
    }
  }

  return { error: null };
}
