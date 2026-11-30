"use server";

import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

const requiredDocuments = ["Foto", "Paspor", "KTP", "Ijazah", "Transkrip Ijazah", "Transkrip Nilai Semester 1-6 (kelas 10-12)"];

function matchesDocumentType(value: string, expected: string) {
  if (value === expected) return true;
  return expected === "Transkrip Nilai Semester 1-6 (kelas 10-12)" && ["Transkrip Nilai Semester 1-6", "Transkrip Nilai"].includes(value);
}

export async function getExistingApplication(intakeId: string) {
  const server = await getSupabaseServerClient();
  const { data: { user } } = await server.auth.getUser();
  if (!user) return { error: null, data: null };
  const admin = getSupabaseAdminClient();
  const { data: registration } = await admin.from("registrations").select("registration_number").eq("auth_user_id", user.id).maybeSingle();
  if (!registration) return { error: null, data: null };
  const { data: intake } = await admin.from("intakes").select("id").eq("code", intakeId).maybeSingle();
  if (!intake) return { error: null, data: null };
  const { data: application, error } = await admin.from("university_applications").select("id, status, university_application_majors(preference_order, major_id, majors(id, name, degree, semester_fee, faculties(name)))").eq("registration_number", registration.registration_number).eq("intake_id", intake.id).maybeSingle();
  return { error: error?.message ?? null, data: application };
}

export async function getApplicationDocumentStatuses() {
  const server = await getSupabaseServerClient();
  const { data: { user } } = await server.auth.getUser();
  if (!user) return { error: "Sesi peserta tidak ditemukan.", data: [] as Array<{ type: string; status: string }> };
  const admin = getSupabaseAdminClient();
  const { data: registration } = await admin.from("registrations").select("registration_number").eq("auth_user_id", user.id).maybeSingle();
  if (!registration) return { error: "Data registrasi peserta tidak ditemukan.", data: [] as Array<{ type: string; status: string }> };
  const { data, error } = await admin.from("participant_documents").select("document_type, status").eq("registration_number", registration.registration_number).in("document_type", [...requiredDocuments, "Transkrip Nilai Semester 1-6", "Transkrip Nilai"]);
  if (error) return { error: error.message, data: [] as Array<{ type: string; status: string }> };
  return { error: null, data: requiredDocuments.map((type) => ({ type, status: data?.find((item) => matchesDocumentType(item.document_type, type))?.status ?? "not_uploaded" })) };
}

export async function submitUniversityApplication(intakeId: string, majorIds: string[]) {
  if (majorIds.length < 1 || majorIds.length > 5) return { error: "Pilih 1 sampai 5 jurusan." };
  const server = await getSupabaseServerClient();
  const { data: { user } } = await server.auth.getUser();
  if (!user) return { error: "Sesi peserta tidak ditemukan." };
  const admin = getSupabaseAdminClient();
  const { data: registration } = await admin.from("registrations").select("registration_number").eq("auth_user_id", user.id).maybeSingle();
  if (!registration) return { error: "Data registrasi peserta tidak ditemukan." };
  const { data: intake } = await admin.from("intakes").select("id, code, university_id, open_date, close_date").eq("code", intakeId).maybeSingle();
  const today = new Date().toISOString().slice(0, 10);
  if (!intake || !intake.open_date || !intake.close_date || today < intake.open_date || today > intake.close_date) return { error: "Intake ini sedang tidak dibuka." };
  const { data: documents, error: documentError } = await admin.from("participant_documents").select("document_type, status").eq("registration_number", registration.registration_number).in("document_type", [...requiredDocuments, "Transkrip Nilai Semester 1-6", "Transkrip Nilai"]);
  if (documentError) return { error: documentError.message };
    const incomplete = requiredDocuments.filter((type) => !documents?.some((doc) => matchesDocumentType(doc.document_type, type) && doc.status === "approved"));
  if (incomplete.length > 0) return { error: `Dokumen wajib belum disetujui: ${incomplete.join(", ")}.` };
  const { data: majors, error: majorError } = await admin.from("majors").select("id, faculties!inner(university_id)").in("id", majorIds);
  if (majorError || !majors || majors.length !== majorIds.length) return { error: "Jurusan yang dipilih tidak valid." };
  const universities = new Set(majors.map((major) => { const faculty = Array.isArray(major.faculties) ? major.faculties[0] : major.faculties; return faculty?.university_id; }));
  if (universities.size !== 1 || !universities.has(intake.university_id)) return { error: "Semua jurusan harus berasal dari universitas pada intake ini." };
  const { data: application, error } = await admin.from("university_applications").insert({ registration_number: registration.registration_number, intake_id: intake.id, status: "submitted" }).select("id").single();
  if (error) return { error: error.message };
  const { error: preferenceError } = await admin.from("university_application_majors").insert(majorIds.map((majorId, index) => ({ application_id: application.id, major_id: majorId, preference_order: index + 1 })));
  if (preferenceError) { await admin.from("university_applications").delete().eq("id", application.id); return { error: preferenceError.message }; }
  return { error: null };
}
