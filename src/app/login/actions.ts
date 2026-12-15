"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";

export async function resolveParticipantIdentifier(identifier: string): Promise<string | null> {
  const value = identifier.trim();
  if (!value) return null;
  const admin = getSupabaseAdminClient();

  const { data: participantByNik } = await admin
    .from("registrations")
    .select("email")
    .eq("nik", value)
    .maybeSingle();
  if (participantByNik?.email) return participantByNik.email;

  const { data: participantByEmail } = await admin
    .from("registrations")
    .select("email")
    .ilike("email", value)
    .maybeSingle();
  return participantByEmail?.email ?? null;
}

export async function verifyParticipantLogin(
  userId: string
): Promise<{ ok: true; mustChangePassword: boolean } | { ok: false; message: string }> {
  const admin = getSupabaseAdminClient();
  const { data: reg } = await admin
    .from("registrations")
    .select("must_change_password")
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (reg) {
    return { ok: true, mustChangePassword: Boolean(reg.must_change_password) };
  }

  const { data: staff } = await admin
    .from("staff")
    .select("id")
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (staff) {
    return {
      ok: false,
      message: "Akun ini terdaftar sebagai staff. Silakan masuk melalui halaman login staff.",
    };
  }

  return { ok: false, message: "Akun peserta tidak ditemukan." };
}

export async function resolveStaffIdentifier(identifier: string): Promise<string | null> {
  const value = identifier.trim();
  if (!value) return null;
  const admin = getSupabaseAdminClient();
  const { data: staff } = await admin
    .from("staff")
    .select("email")
    .ilike("email", value)
    .not("email", "is", null)
    .maybeSingle();
  return staff?.email ?? null;
}

export async function verifyStaffLogin(
  userId: string
): Promise<{ ok: true; mustChangePassword: boolean } | { ok: false; message: string }> {
  const admin = getSupabaseAdminClient();
  const { data: staff } = await admin
    .from("staff")
    .select("status, must_change_password")
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (staff) {
    if (staff.status !== "active") {
      return { ok: false, message: "Akun staff ini tidak aktif. Hubungi administrator." };
    }
    return { ok: true, mustChangePassword: Boolean(staff.must_change_password) };
  }

  const { data: reg } = await admin
    .from("registrations")
    .select("id")
    .eq("auth_user_id", userId)
    .maybeSingle();

  if (reg) {
    return {
      ok: false,
      message: "Akun ini terdaftar sebagai peserta. Silakan masuk melalui halaman login peserta.",
    };
  }

  return { ok: false, message: "Akun staff tidak ditemukan." };
}
