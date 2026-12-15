"use server";

import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

export type StudentApplication = { id: string; applicationNumber: string; university: string; intake: string; majors: string[]; acceptedMajor: string | null; submittedAt: string; status: string };

async function getRegistrationNumber() {
  const server = await getSupabaseServerClient();
  const { data: { user } } = await server.auth.getUser();
  if (!user) return null;
  const { data } = await getSupabaseAdminClient().from("registrations").select("registration_number").eq("auth_user_id", user.id).maybeSingle();
  return data?.registration_number ?? null;
}

function mapApplication(item: any): StudentApplication {
  const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes;
  const university = intake?.universities && (Array.isArray(intake.universities) ? intake.universities[0] : intake.universities);
  const majors = (item.university_application_majors ?? []).sort((a: any, b: any) => a.preference_order - b.preference_order).map((choice: any) => { const major = Array.isArray(choice.majors) ? choice.majors[0] : choice.majors; return major?.name; }).filter(Boolean);
  return { id: item.id, applicationNumber: item.application_number, university: university?.name ?? "-", intake: intake?.name ?? "-", majors, acceptedMajor: item.accepted_major ?? null, submittedAt: item.submitted_at, status: item.status };
}

export async function fetchStudentApplications() {
  const registrationNumber = await getRegistrationNumber();
  if (!registrationNumber) return { ok: true as const, data: [] as StudentApplication[] };
  const { data, error } = await getSupabaseAdminClient().from("university_applications").select("id, application_number, status, accepted_major, submitted_at, intakes(name, universities(name)), university_application_majors(preference_order, majors(name))").eq("registration_number", registrationNumber).order("submitted_at", { ascending: false });
  if (error) return { ok: false as const, message: error.message, data: [] as StudentApplication[] };
  return { ok: true as const, data: (data ?? []).map(mapApplication) };
}

export async function fetchStudentApplication(applicationNumber: string) {
  const registrationNumber = await getRegistrationNumber();
  if (!registrationNumber) return { ok: false as const, message: "Sesi peserta tidak ditemukan." };
  const admin = getSupabaseAdminClient();
  const select = "id, application_number, status, accepted_major, submitted_at, intakes(name, open_date, close_date, announcement, universities(name, city)), university_application_majors(preference_order, majors(name, degree, semester_fee, faculties(name)))";
  let query = admin.from("university_applications").select(select).eq("registration_number", registrationNumber).eq("application_number", applicationNumber).maybeSingle();
  let { data, error } = await query;
  if (!data && !error) {
    const byId = await admin.from("university_applications").select(select).eq("registration_number", registrationNumber).eq("id", applicationNumber).maybeSingle();
    data = byId.data;
    error = byId.error;
  }
  if (error || !data) return { ok: false as const, message: error?.message ?? "Aplikasi tidak ditemukan." };
  return { ok: true as const, data: mapApplication(data) };
}
