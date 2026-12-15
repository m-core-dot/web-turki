"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";

export type StudentBillItem = {
  id: string;
  label: string;
  amount: number;
};

export type StudentBill = {
  id: string;
  billNumber: string;
  title: string;
  universityName: string | null;
  acceptedMajor: string | null;
  totalAmount: number;
  dueDate: string | null;
  notes: string | null;
  status: "unpaid" | "waiting_verification" | "verified" | "rejected";
  proofFileName: string | null;
  proofUrl: string | null;
  proofUploadedAt: string | null;
  items: StudentBillItem[];
};

async function getParticipantRegistration() {
  const server = await getSupabaseServerClient();
  const {
    data: { user },
  } = await server.auth.getUser();
  if (!user) return null;

  const { data } = await getSupabaseAdminClient()
    .from("registrations")
    .select("registration_number, full_name, batch")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return data;
}

export async function getStudentBills() {
  const registration = await getParticipantRegistration();
  if (!registration) {
    return { ok: false as const, message: "Sesi peserta tidak ditemukan.", data: [] as StudentBill[] };
  }

  const { data, error } = await getSupabaseAdminClient()
    .from("participant_bills")
    .select(
      "id, bill_number, title, university_name, accepted_major, total_amount, due_date, notes, status, proof_file_name, proof_url, proof_uploaded_at, participant_bill_items(id, label, amount, sort_order)"
    )
    .eq("registration_number", registration.registration_number)
    .order("created_at", { ascending: false });

  if (error) {
    return { ok: false as const, message: error.message, data: [] as StudentBill[] };
  }

  const bills: StudentBill[] = (data ?? []).map((bill) => {
    const rawItems = Array.isArray(bill.participant_bill_items) ? bill.participant_bill_items : [];
    const sorted = [...rawItems]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((item) => ({
        id: item.id,
        label: item.label,
        amount: Number(item.amount ?? 0),
      }));

    return {
      id: bill.id,
      billNumber: bill.bill_number,
      title: bill.title,
      universityName: bill.university_name,
      acceptedMajor: bill.accepted_major,
      totalAmount: Number(bill.total_amount ?? 0),
      dueDate: bill.due_date,
      notes: bill.notes,
      status: bill.status as StudentBill["status"],
      proofFileName: bill.proof_file_name,
      proofUrl: bill.proof_url,
      proofUploadedAt: bill.proof_uploaded_at,
      items: sorted,
    };
  });

  return { ok: true as const, data: bills };
}

export async function uploadBillPaymentProof(billId: string, formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, message: "Pilih file bukti pembayaran terlebih dahulu." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false as const, message: "Ukuran file maksimal 5 MB." };
  }
  if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
    return { ok: false as const, message: "Format file harus PDF, JPG, atau PNG." };
  }

  const registration = await getParticipantRegistration();
  if (!registration) {
    return { ok: false as const, message: "Sesi peserta tidak ditemukan." };
  }

  const admin = getSupabaseAdminClient();
  const { data: bill, error: billError } = await admin
    .from("participant_bills")
    .select("id, bill_number, status")
    .eq("id", billId)
    .eq("registration_number", registration.registration_number)
    .maybeSingle();

  if (billError || !bill) {
    return { ok: false as const, message: "Tagihan tidak ditemukan." };
  }
  if (bill.status === "verified") {
    return { ok: false as const, message: "Tagihan ini sudah terverifikasi lunas." };
  }

  const appsScriptUrl = process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL;
  const token = process.env.GOOGLE_DRIVE_APPS_SCRIPT_TOKEN;
  if (!appsScriptUrl || !token) {
    return { ok: false as const, message: "Integrasi Google Drive belum dikonfigurasi di server." };
  }

  const extension = file.name.includes(".") ? `.${file.name.split(".").pop()}` : "";
  const fileName = `${registration.full_name} - ${bill.bill_number}${extension}`;

  const response = await fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      registrationNumber: registration.registration_number,
      studentName: registration.full_name,
      batch: registration.batch,
      category: "pembayaran_peserta",
      fileName,
      mimeType: file.type,
      base64: Buffer.from(await file.arrayBuffer()).toString("base64"),
    }),
    cache: "no-store",
  });

  const result = (await response.json()) as {
    ok?: boolean;
    message?: string;
    fileId?: string;
    webViewLink?: string;
    fileName?: string;
  };

  if (!response.ok || !result.ok || !result.fileId) {
    return { ok: false as const, message: result.message || "Bukti pembayaran gagal disimpan." };
  }

  const { error } = await admin
    .from("participant_bills")
    .update({
      proof_file_name: result.fileName || fileName,
      proof_drive_file_id: result.fileId,
      proof_url: result.webViewLink || null,
      proof_uploaded_at: new Date().toISOString(),
      status: "waiting_verification",
      updated_at: new Date().toISOString(),
    })
    .eq("id", bill.id);

  if (error) {
    return { ok: false as const, message: error.message };
  }

  revalidatePath("/portal/pembayaran");
  revalidatePath("/admin/keuangan/tagihan");
  return { ok: true as const };
}
