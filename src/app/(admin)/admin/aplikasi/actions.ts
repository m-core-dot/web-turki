"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminApplication = { id: string; applicationNumber: string; registrationNumber: string; student: string; university: string; intake: string; majors: string; submittedAt: string; status: string };

export async function fetchApplications() {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin.from("university_applications").select("id, application_number, registration_number, status, submitted_at, registrations(full_name), intakes(name, universities(name)), university_application_majors(preference_order, majors(name))").order("submitted_at", { ascending: false });
  if (error) return { ok: false as const, message: error.message, data: [] as AdminApplication[] };
  return { ok: true as const, data: (data ?? []).map((item) => { const registration = Array.isArray(item.registrations) ? item.registrations[0] : item.registrations; const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes; const university = intake?.universities && (Array.isArray(intake.universities) ? intake.universities[0] : intake.universities); const choices = (item.university_application_majors ?? []).sort((a, b) => a.preference_order - b.preference_order).map((choice) => { const major = Array.isArray(choice.majors) ? choice.majors[0] : choice.majors; return major?.name; }).filter(Boolean); return { id: item.id, applicationNumber: item.application_number, registrationNumber: item.registration_number, student: registration?.full_name ?? item.registration_number, university: university?.name ?? "-", intake: intake?.name ?? "-", majors: choices.join(", "), submittedAt: new Date(item.submitted_at).toLocaleDateString("id-ID"), status: item.status }; }) };
}

export async function updateApplicationStatus(id: string, status: "submitted" | "under_review" | "sent_to_university" | "accepted" | "rejected") {
  const { error } = await getSupabaseAdminClient().from("university_applications").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
  return error ? { error: error.message } : { error: null };
}
