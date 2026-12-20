"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type University = {
  id: string;
  code: string;
  name: string;
  city: string;
  universityType: "public" | "private";
  status: "active" | "inactive";
  faculties: number;
  majors: number;
  intakes: number;
};

export async function fetchUniversities() {
  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("universities")
      .select("id, code, name, city, university_type, status")
      .order("name", { ascending: true });

    if (error) {
      return { ok: false as const, message: error.message, data: [] as University[] };
    }

    // Related counts are supplementary. A missing optional table/column must not
    // hide the university directory itself.
    const universities = await Promise.all(
      (data ?? []).map(async (university) => {
        let faculties = 0;
        let majors = 0;
        let intakes = 0;

        const facultyResult = await supabase
          .from("faculties")
          .select("id", { count: "exact" })
          .eq("university_id", university.id);
        if (!facultyResult.error) {
          faculties = facultyResult.count ?? 0;
          const facultyIds = (facultyResult.data ?? []).map((faculty) => faculty.id);
          if (facultyIds.length > 0) {
            const majorResult = await supabase
              .from("majors")
              .select("id", { count: "exact", head: true })
              .in("faculty_id", facultyIds);
            majors = majorResult.error ? 0 : majorResult.count ?? 0;
          }
        }

        const intakeResult = await supabase
          .from("intakes")
          .select("id", { count: "exact", head: true })
          .eq("university_id", university.id);
        if (!intakeResult.error) intakes = intakeResult.count ?? 0;

        return { ...university, universityType: university.university_type, faculties, majors, intakes } as University;
      })
    );

    return { ok: true as const, data: universities };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Koneksi database gagal.";
    return { ok: false as const, message, data: [] as University[] };
  }
}

export async function saveUniversity(values: { id?: string; name: string; city: string; universityType: "public" | "private"; status: "active" | "inactive" }) {
  const supabase = getSupabaseAdminClient();
  const details = { name: values.name.trim(), city: values.city.trim(), university_type: values.universityType, status: values.status };
  let result;
  if (values.id) {
    result = await supabase.from("universities").update(details).eq("id", values.id).select("id, code, name, city, university_type, status").single();
  } else {
    const codeResult = await supabase.rpc("next_university_code");
    if (codeResult.error) return { ok: false as const, message: codeResult.error.message };
    result = await supabase.from("universities").insert({ code: codeResult.data, ...details }).select("id, code, name, city, university_type, status").single();
  }
  if (result.error) return { ok: false as const, message: result.error.message };
  return { ok: true as const, data: { ...result.data, universityType: result.data.university_type, faculties: 0, majors: 0, intakes: 0 } as University };
}

export async function deleteUniversity(id: string) {
  const { error } = await getSupabaseAdminClient().from("universities").delete().eq("id", id);
  if (error) return { ok: false as const, message: error.message };
  return { ok: true as const };
}
