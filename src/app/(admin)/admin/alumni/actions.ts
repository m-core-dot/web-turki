"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type AdminAlumniRow = {
  id: string;
  alumniNumber: string;
  studentId: string;
  registrationNumber: string;
  name: string;
  email: string;
  destination: string;
  acceptedMajor: string | null;
  graduationYear: string;
  studyStatus: "Lulus" | "Sedang Berjalan";
};

export type EligibleAlumniCandidate = {
  billId: string;
  billNumber: string;
  registrationNumber: string;
  fullName: string;
  email: string;
  universityName: string;
  acceptedMajor: string | null;
  defaultGraduationYear: string;
};

export async function fetchAlumni() {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("alumni")
    .select(
      "id, alumni_number, registration_id, registration_number, full_name, email, university_name, accepted_major, graduation_year, study_status"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return { ok: false as const, message: error.message, data: [] as AdminAlumniRow[] };
  }

  const rows: AdminAlumniRow[] = (data ?? []).map((item) => ({
    id: item.id,
    alumniNumber: item.alumni_number,
    studentId: item.registration_id ?? item.registration_number,
    registrationNumber: item.registration_number,
    name: item.full_name,
    email: item.email ?? "-",
    destination: item.university_name,
    acceptedMajor: item.accepted_major ?? null,
    graduationYear: item.graduation_year,
    studyStatus: (item.study_status === "Lulus" ? "Lulus" : "Sedang Berjalan") as AdminAlumniRow["studyStatus"],
  }));

  return { ok: true as const, data: rows };
}

export async function fetchEligibleAlumniCandidates() {
  const admin = getSupabaseAdminClient();
  const [{ data: bills, error: billsError }, { data: existingAlumni, error: alumniError }] = await Promise.all([
    admin
      .from("participant_bills")
      .select("id, bill_number, registration_number, participant_name, university_name, accepted_major, created_at")
      .eq("status", "verified")
      .order("created_at", { ascending: false }),
    admin.from("alumni").select("bill_id"),
  ]);

  if (billsError) {
    return { ok: false as const, message: billsError.message, data: [] as EligibleAlumniCandidate[] };
  }
  if (alumniError) {
    return { ok: false as const, message: alumniError.message, data: [] as EligibleAlumniCandidate[] };
  }

  const usedBillIds = new Set((existingAlumni ?? []).map((row) => row.bill_id).filter(Boolean));
  const eligibleBills = (bills ?? []).filter((b) => !usedBillIds.has(b.id));

  if (eligibleBills.length === 0) {
    return { ok: true as const, data: [] as EligibleAlumniCandidate[] };
  }

  const regNumbers = Array.from(new Set(eligibleBills.map((b) => b.registration_number)));
  const { data: registrations } = await admin
    .from("registrations")
    .select("registration_number, email, batch")
    .in("registration_number", regNumbers);

  const regMap = new Map((registrations ?? []).map((r) => [r.registration_number, r]));
  const currentYear = new Date().getFullYear();

  const candidates: EligibleAlumniCandidate[] = eligibleBills.map((bill) => {
    const reg = regMap.get(bill.registration_number);
    const batchYear = Number(reg?.batch) || currentYear;
    return {
      billId: bill.id,
      billNumber: bill.bill_number,
      registrationNumber: bill.registration_number,
      fullName: bill.participant_name,
      email: reg?.email ?? "-",
      universityName: bill.university_name ?? "Universitas",
      acceptedMajor: bill.accepted_major ?? null,
      defaultGraduationYear: String(batchYear + 4),
    };
  });

  return { ok: true as const, data: candidates };
}

export async function createAlumniFromBills(input: {
  billIds: string[];
  graduationYear?: string;
  studyStatus: "Lulus" | "Sedang Berjalan";
}) {
  const uniqueBillIds = Array.from(new Set(input.billIds.filter(Boolean)));
  if (uniqueBillIds.length === 0) {
    return { ok: false as const, message: "Pilih minimal satu peserta terlebih dahulu." };
  }

  const admin = getSupabaseAdminClient();
  const [{ data: bills, error: billError }, { data: existingAlumni }] = await Promise.all([
    admin
      .from("participant_bills")
      .select("id, registration_number, participant_name, university_name, accepted_major, status")
      .in("id", uniqueBillIds)
      .eq("status", "verified"),
    admin.from("alumni").select("bill_id").in("bill_id", uniqueBillIds),
  ]);

  if (billError) {
    return { ok: false as const, message: billError.message };
  }

  const existingSet = new Set((existingAlumni ?? []).map((row) => row.bill_id).filter(Boolean));
  const targetBills = (bills ?? []).filter((b) => !existingSet.has(b.id));

  if (targetBills.length === 0) {
    return { ok: false as const, message: "Peserta yang dipilih tidak valid atau sudah terdaftar sebagai alumni." };
  }

  const regNumbers = Array.from(new Set(targetBills.map((b) => b.registration_number)));
  const { data: registrations } = await admin
    .from("registrations")
    .select("id, registration_number, email, batch")
    .in("registration_number", regNumbers);

  const regMap = new Map((registrations ?? []).map((r) => [r.registration_number, r]));
  const currentYear = new Date().getFullYear();
  const alumniNumbers: string[] = [];

  for (const bill of targetBills) {
    const rpc = await admin.rpc("next_alumni_number");
    if (rpc.error || !rpc.data) {
      return { ok: false as const, message: rpc.error?.message || "Gagal membuat ID Alumni." };
    }
    const alumniNumber = String(rpc.data);
    const reg = regMap.get(bill.registration_number);
    const batchYear = Number(reg?.batch) || currentYear;
    const gradYear = input.graduationYear?.trim() || String(batchYear + 4);

    const { error: insertError } = await admin.from("alumni").insert({
      alumni_number: alumniNumber,
      bill_id: bill.id,
      registration_id: reg?.id ?? null,
      registration_number: bill.registration_number,
      full_name: bill.participant_name,
      email: reg?.email ?? null,
      university_name: bill.university_name ?? "Universitas",
      accepted_major: bill.accepted_major ?? null,
      graduation_year: gradYear,
      study_status: input.studyStatus,
    });

    if (insertError) {
      return { ok: false as const, message: insertError.message };
    }
    alumniNumbers.push(alumniNumber);
  }

  revalidatePath("/admin/alumni");
  return { ok: true as const, createdCount: alumniNumbers.length, alumniNumbers };
}
