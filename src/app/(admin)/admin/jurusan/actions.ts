"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type FacultyMajor = {
  id: string;
  code: string;
  name: string;
  faculty: string;
  university: string;
  degree: string;
  academicYear: string | null;
  currency: "TRY" | "USD";
  status: "active" | "inactive";
  semesterFee: number | null;
  type: "faculty" | "major";
};

export async function fetchUniversitiesForMajorForm() {
  const { data, error } = await getSupabaseAdminClient().from("universities").select("id, name, city").eq("status", "active").order("name");
  if (error) return { ok: false as const, message: error.message, data: [] as Array<{ id: string; name: string; city: string }> };
  return { ok: true as const, data: data ?? [] };
}

async function generateFallbackCode(table: "faculties" | "majors", prefix: "FAC" | "MJR") {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.from(table).select("code").like("code", `${prefix}-%`);
  if (error) throw new Error(error.message);

  const usedCodes = new Set((data ?? []).map((item) => String(item.code)));
  const numbers = [...usedCodes]
    .map((code) => Number(code.replace(`${prefix}-`, "")))
    .filter((number) => Number.isFinite(number));
  let nextNumber = (numbers.length > 0 ? Math.max(...numbers) : 0) + 1;
  let candidate = `${prefix}-${String(nextNumber).padStart(3, "0")}`;
  while (usedCodes.has(candidate)) {
    nextNumber += 1;
    candidate = `${prefix}-${String(nextNumber).padStart(3, "0")}`;
  }
  return candidate;
}

async function nextCode(table: "faculties" | "majors", prefix: "FAC" | "MJR", rpcName: "next_faculty_code" | "next_major_code") {
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.rpc(rpcName);
  if (error && !error.message.toLowerCase().includes("could not find the function")) throw new Error(error.message);

  if (data) {
    const candidate = String(data);
    const { data: existing, error: lookupError } = await supabase.from(table).select("code").eq("code", candidate).maybeSingle();
    if (lookupError) throw new Error(lookupError.message);
    if (!existing) return candidate;
  }

  return generateFallbackCode(table, prefix);
}

async function insertMajorWithUniqueCode(values: { facultyId: string; name: string; degree: string; academicYear: string | null; currency: "TRY" | "USD"; status: "active" | "inactive"; semesterFee: number | null }) {
  const supabase = getSupabaseAdminClient();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    // The database RPC can return a stale sequence value, so use a unique fallback per attempt.
    const generatedCode = await nextCode("majors", "MJR", "next_major_code");
    const code = attempt === 0 ? generatedCode : `MJR-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0")}`;
    const { error } = await supabase.from("majors").insert({
      faculty_id: values.facultyId,
      code,
      name: values.name,
      degree: values.degree,
      academic_year: values.academicYear,
      currency: values.currency,
      status: values.status,
      semester_fee: values.semesterFee,
    });
    if (!error) return;
    if (!error.message.includes("majors_code_key")) throw new Error(error.message);
  }
  throw new Error("Tidak dapat membuat kode unik jurusan setelah beberapa percobaan.");
}

export async function createFacultyMajor(values: { name: string; universityId: string; faculty: string; degree: string; academicYear: string | null; currency: "TRY" | "USD"; status: "active" | "inactive"; semesterFee: number | null }) {
  const supabase = getSupabaseAdminClient();
  const { data: faculty, error: facultyError } = await supabase
    .from("faculties")
    .select("id")
    .eq("university_id", values.universityId)
    .eq("name", values.faculty)
    .maybeSingle();
  if (facultyError) throw new Error(facultyError.message);

  let facultyId = faculty?.id;
  if (!facultyId) {
    let code: string;
    try {
      code = await nextCode("faculties", "FAC", "next_faculty_code");
    } catch (codeError) {
      throw new Error(`Gagal membuat kode fakultas: ${codeError instanceof Error ? codeError.message : "kode tidak tersedia"}`);
    }
    const { data: createdFaculty, error: insertFacultyError } = await supabase
      .from("faculties")
      .insert({ university_id: values.universityId, code, name: values.faculty, status: values.status })
      .select("id")
      .single();
    if (insertFacultyError) throw new Error(insertFacultyError.message);
    facultyId = createdFaculty.id;
  }

  let majorCode: string;
  try {
    majorCode = await nextCode("majors", "MJR", "next_major_code");
  } catch (codeError) {
    throw new Error(`Gagal membuat kode jurusan: ${codeError instanceof Error ? codeError.message : "kode tidak tersedia"}`);
  }
  await insertMajorWithUniqueCode({ facultyId, name: values.name, degree: values.degree, academicYear: values.academicYear, currency: values.currency, status: values.status, semesterFee: values.semesterFee });
  return { ok: true as const };
}

export async function updateFacultyMajor(id: string, values: { name: string; universityId: string; faculty: string; degree: string; academicYear: string | null; currency: "TRY" | "USD"; status: "active" | "inactive"; semesterFee: number | null }) {
  const supabase = getSupabaseAdminClient();
  const { data: faculty, error: facultyError } = await supabase
    .from("faculties")
    .select("id")
    .eq("university_id", values.universityId)
    .eq("name", values.faculty)
    .maybeSingle();
  if (facultyError) throw new Error(facultyError.message);

  let facultyId = faculty?.id;
  if (!facultyId) {
    const code = await nextCode("faculties", "FAC", "next_faculty_code");
    const { data: createdFaculty, error: insertFacultyError } = await supabase
      .from("faculties")
      .insert({ university_id: values.universityId, code, name: values.faculty, status: values.status })
      .select("id")
      .single();
    if (insertFacultyError) throw new Error(insertFacultyError.message);
    facultyId = createdFaculty.id;
  }

  const { error } = await supabase
    .from("majors")
    .update({ faculty_id: facultyId, name: values.name, degree: values.degree, academic_year: values.academicYear, currency: values.currency, status: values.status, semester_fee: values.semesterFee })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return { ok: true as const };
}

export async function importFacultyMajors(rows: Array<{ name: string; universityId: string; faculty: string; degree: string; academicYear: string | null; currency: "TRY" | "USD"; status: "active" | "inactive"; semesterFee: number | null }>) {
  const supabase = getSupabaseAdminClient();
  let created = 0;
  let updated = 0;

  for (const row of rows) {
    const { data: faculty, error: facultyError } = await supabase
      .from("faculties")
      .select("id")
      .eq("university_id", row.universityId)
      .eq("name", row.faculty)
      .maybeSingle();
    if (facultyError) throw new Error(facultyError.message);

    let facultyId = faculty?.id;
    if (!facultyId) {
      const code = await nextCode("faculties", "FAC", "next_faculty_code");
      const { data: createdFaculty, error: insertFacultyError } = await supabase
        .from("faculties")
        .insert({ university_id: row.universityId, code, name: row.faculty, status: row.status })
        .select("id")
        .single();
      if (insertFacultyError) throw new Error(insertFacultyError.message);
      facultyId = createdFaculty.id;
    }

    const { data: existingMajor, error: majorLookupError } = await supabase
      .from("majors")
      .select("id")
      .eq("faculty_id", facultyId)
      .eq("name", row.name)
      .eq("degree", row.degree)
      .maybeSingle();
    if (majorLookupError) throw new Error(majorLookupError.message);

    if (existingMajor) {
      const { error } = await supabase
        .from("majors")
        .update({ academic_year: row.academicYear, currency: row.currency, status: row.status, semester_fee: row.semesterFee })
        .eq("id", existingMajor.id);
      if (error) throw new Error(error.message);
      updated += 1;
    } else {
      await insertMajorWithUniqueCode({ facultyId, name: row.name, degree: row.degree, academicYear: row.academicYear, currency: row.currency, status: row.status, semesterFee: row.semesterFee });
      created += 1;
    }
  }

  return { ok: true as const, count: rows.length, created, updated };
}

export async function fetchFacultyMajors() {
  const { data, error } = await getSupabaseAdminClient()
    .from("majors")
    .select("id, code, name, degree, academic_year, currency, status, semester_fee, faculties!inner(name, universities!inner(name))")
    .order("name");
  if (error) return { ok: false as const, message: error.message, data: [] as FacultyMajor[] };
  return {
    ok: true as const,
    data: (data ?? []).map((item) => {
      const faculty = item.faculties as unknown as { name: string; universities: { name: string } };
      return { id: item.id, code: item.code, name: item.name, degree: item.degree, academicYear: item.academic_year, currency: (item.currency === "USD" ? "USD" : "TRY") as "TRY" | "USD", status: item.status, semesterFee: item.semester_fee, faculty: faculty.name, university: faculty.universities.name, type: "major" as const };
    }),
  };
}

