"use server";

import { createRegistration } from "@/lib/registrations";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { sendRegistrationWhatsApp } from "@/lib/omnichat";

export async function checkPublicNik(nik: string) {
  const { data, error } = await getSupabaseAdminClient().from("registrations").select("status").eq("nik", nik).neq("status", "rejected").maybeSingle();
  if (error) return { available: false, message: "NIK tidak dapat diverifikasi saat ini." };
  if (!data) return { available: true, message: "" };
  return data.status === "approved"
    ? { available: false, message: "NIK sudah terdaftar dan registrasinya telah disetujui." }
    : { available: false, message: "NIK sudah terdaftar dan registrasinya masih menunggu review." };
}

type WilayahItem = { id: string; name: string };

const WILAYAH_API_BASE = "https://emsifa.github.io/api-wilayah-indonesia/api";

export async function getMajorSuggestions() {
  const { data, error } = await getSupabaseAdminClient()
    .from("majors")
    .select("name, degree")
    .eq("status", "active")
    .order("name");

  if (error) return { majors: [] as Array<{ value: string; label: string }> };
  const suggestions = new Map<string, { value: string; label: string }>();
  for (const item of data ?? []) {
    const name = item.name?.trim();
    if (!name) continue;
    const degree = item.degree?.trim();
    const value = degree ? `${name} (${degree})` : name;
    suggestions.set(value, { value, label: degree ? `${name} (${degree})` : name });
  }
  return { majors: Array.from(suggestions.values()).sort((a, b) => a.label.localeCompare(b.label)) };
}

export async function getAddressSuggestions() {
  try {
    const provRes = await fetch(`${WILAYAH_API_BASE}/provinces.json`, {
      next: { revalidate: 86400 },
    });
    if (!provRes.ok) return { cities: [] as string[], provinces: [] as string[] };
    const provinceRows = (await provRes.json()) as WilayahItem[];
    const provinces = provinceRows.map((p) => p.name.trim()).filter(Boolean).sort();

    const regencyResults = await Promise.allSettled(
      provinceRows.map(async (prov) => {
        const res = await fetch(`${WILAYAH_API_BASE}/regencies/${encodeURIComponent(prov.id)}.json`, {
          next: { revalidate: 86400 },
        });
        if (!res.ok) return [] as WilayahItem[];
        return (await res.json()) as WilayahItem[];
      })
    );

    const citySet = new Set<string>();
    for (const result of regencyResults) {
      if (result.status === "fulfilled") {
        for (const item of result.value) {
          const name = item.name?.trim();
          if (name) citySet.add(name);
        }
      }
    }

    return {
      cities: Array.from(citySet).sort(),
      provinces,
    };
  } catch {
    return { cities: [] as string[], provinces: [] as string[] };
  }
}

export async function getPaymentQuote() {
  const currentYear = new Date().getFullYear();
  const { count, error } = await getSupabaseAdminClient()
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("batch", currentYear);
  if (error) return { ok: false as const, message: "Nominal pembayaran belum dapat dihitung." };
  const uniqueCode = (count ?? 0) + 1;
  return { ok: true as const, baseAmount: 1500000, uniqueCode, totalAmount: 1500000 + uniqueCode };
}

export async function submitPublicRegistration(values: Record<string, string | string[]>, proof: { name: string; type: string; size: number; data: string }) {
  const majors = Array.isArray(values.majors) ? values.majors : [];
  const input = {
    values: {
      programLevel: String(values.programLevel ?? ""),
      fullName: String(values.fullName ?? ""),
      birthPlace: String(values.birthPlace ?? ""),
      birthDate: String(values.birthDate ?? ""),
      gender: String(values.gender ?? ""),
      passport: String(values.passportNumber ?? ""),
      nik: String(values.nik ?? ""),
      telegram: String(values.telegram ?? ""),
      email: String(values.email ?? ""),
      phone: String(values.phone ?? ""),
      fatherName: String(values.fatherName ?? ""),
      fatherPhone: String(values.parentPhone ?? ""),
      motherName: String(values.motherName ?? ""),
      motherPhone: String(values.parentPhone ?? ""),
      address: String(values.address ?? ""),
      rtRw: `${String(values.rt ?? "").trim() || "-"}/${String(values.rw ?? "").trim() || "-"}`,
      village: String(values.village ?? ""),
      district: String(values.district ?? ""),
      regency: String(values.regency ?? ""),
      province: String(values.province ?? ""),
      postalCode: String(values.postalCode ?? "").trim() || "-",
      school: String(values.school ?? ""),
      schoolCity: String(values.schoolCity ?? ""),
      schoolProvince: String(values.schoolProvince ?? ""),
      major: String(values.schoolMajor ?? ""),
      preferenceOne: String(majors[0] ?? ""),
      preferenceTwo: String(majors[1] ?? ""),
      preferenceThree: String(majors[2] ?? ""),
    },
    source: String(values.source ?? ""),
    sourceOther: String(values.sourceOther ?? ""),
  };

  try {
    if (!proof?.name || !["application/pdf", "image/jpeg", "image/png"].includes(proof.type) || proof.size > 5 * 1024 * 1024) return { ok: false as const, message: "Bukti pembayaran wajib berupa PDF, JPG, atau PNG maksimal 5 MB." };
    const admin = getSupabaseAdminClient();
    const storagePath = `pending/${crypto.randomUUID()}-${proof.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const appsScriptUrl = process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL;
    const token = process.env.GOOGLE_DRIVE_APPS_SCRIPT_TOKEN;
    let driveMetadata: { fileId: string; webViewLink: string; fileName: string } | null = null;
    if (appsScriptUrl && token) {
      const response = await fetch(appsScriptUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, registrationNumber: `pending-${crypto.randomUUID()}`, studentName: String(values.fullName ?? ""), batch: new Date().getFullYear(), category: "bukti_pembayaran", fileName: proof.name, mimeType: proof.type, base64: proof.data }), cache: "no-store" });
      let result: { ok?: boolean; message?: string; fileId?: string; webViewLink?: string; fileName?: string } = {};
      try {
        result = await response.json() as typeof result;
      } catch {
        result = {};
      }
      if (response.ok && result.ok && result.fileId && result.webViewLink) {
        driveMetadata = { fileId: result.fileId, webViewLink: result.webViewLink, fileName: result.fileName || proof.name };
      }
    }

    if (!driveMetadata) {
      const upload = await admin.storage.from("registration-proofs").upload(storagePath, Buffer.from(proof.data, "base64"), { contentType: proof.type, upsert: false });
      if (upload.error) return { ok: false as const, message: "Bukti pembayaran gagal diunggah. Periksa konfigurasi Google Drive atau bucket registration-proofs." };
    }
    const currentYear = new Date().getFullYear();
    const { count } = await admin.from("registrations").select("id", { count: "exact", head: true }).eq("batch", currentYear);
    const uniqueCode = (count ?? 0) + 1;
    const amount = 1500000 + uniqueCode;
    const { data, error } = await createRegistration(input, { amount, uniqueCode, proofFileName: driveMetadata?.fileName || proof.name, proofStoragePath: driveMetadata?.webViewLink || storagePath, proofDriveFileId: driveMetadata?.fileId, proofDriveUrl: driveMetadata?.webViewLink });
    if (error?.code === "23505" || error?.code === "NIK_ACTIVE") return { ok: false as const, message: error.message };
    if (error) {
      console.error("Failed to create public registration", {
        code: error.code,
        message: error.message,
        details: "details" in error ? error.details : undefined,
        hint: "hint" in error ? error.hint : undefined,
      });
      if (error.code === "42703" || error.code === "PGRST204") return { ok: false as const, message: "Kolom pembayaran belum tersedia di database. Jalankan migration pembayaran di Supabase terlebih dahulu." };
      if (error.code === "23514") return { ok: false as const, message: "Data pembayaran tidak sesuai aturan database. Pastikan migration pembayaran sudah diterapkan." };
      return { ok: false as const, message: error.message || "Registrasi gagal disimpan. Coba lagi." };
    }
    const whatsapp = await sendRegistrationWhatsApp({ phone: input.values.phone, participantName: input.values.fullName });
    if (!whatsapp.ok) console.error("Registration saved but WhatsApp notification failed", whatsapp.message);
    return { ok: true as const, data, whatsappSent: whatsapp.ok };
  } catch (error) {
    console.error("Invalid public registration", error);
    return { ok: false as const, message: "Data registrasi belum lengkap atau tidak valid." };
  }
}
