"use server";

import { getSupabaseAdminClient, getSupabaseServerClient, defaultPassword } from "@/lib/supabase/server";
import { sendRegistrationApprovedWhatsApp, sendRegistrationRejectedWhatsApp } from "@/lib/omnichat";

async function writeAuditLog(action: string, target: string) {
  const admin = getSupabaseAdminClient();
  const server = await getSupabaseServerClient();
  const { data: { user } } = await server.auth.getUser();
  if (!user) return;

  const { data: staff } = await admin.from("staff").select("name").eq("auth_user_id", user.id).maybeSingle();
  await admin.from("audit_logs").insert({
    actor_id: user.id,
    actor_name: staff?.name || user.email || "Unknown user",
    action,
    target,
  });
}

export async function fetchRegistration(id: string) {
  const { data, error } = await getSupabaseAdminClient()
    .from("registrations")
    .select("*")
    .eq("registration_number", id)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch registration", error);
    return { ok: false as const, message: `Detail registrasi gagal dimuat: ${error.message}` };
  }
  if (!data) return { ok: false as const, message: "Registrasi tidak ditemukan." };
  return { ok: true as const, data };
}

function getDriveFileId(value: string) {
  const match = value.match(/[?&]id=([^&]+)/) || value.match(/\/d\/([^/]+)/);
  return match?.[1] || value;
}

export async function getRegistrationProofUrl(fileUrl: string, fileName?: string) {
  if (!fileUrl) return { ok: false as const, message: "Bukti pendaftaran tidak tersedia." };
  const fileId = getDriveFileId(fileUrl);
  const isPdf = fileName?.toLowerCase().endsWith(".pdf");
  return { ok: true as const, url: isPdf ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview` : `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1200` };
}

export async function uploadRegistrationProof(registrationNumber: string, formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false as const, message: "Pilih file bukti pendaftaran terlebih dahulu." };
  if (file.size > 10 * 1024 * 1024) return { ok: false as const, message: "Ukuran file maksimal 10 MB." };
  const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
  if (!allowedTypes.includes(file.type)) return { ok: false as const, message: "Format file harus PDF, JPG, atau PNG." };

  const supabase = getSupabaseAdminClient();
  const { data: registration, error: lookupError } = await supabase
    .from("registrations")
    .select("full_name, batch")
    .eq("registration_number", registrationNumber)
    .single();
  if (lookupError || !registration) return { ok: false as const, message: "Data registrasi tidak ditemukan." };

  const appsScriptUrl = process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbzccmR7MuKcjs4Zhh_1FSk2W0fJuKI0CPsmgvv0slJy4qldEImrrgrhhRAb3n81M8ko/exec";
  const token = process.env.GOOGLE_DRIVE_APPS_SCRIPT_TOKEN;
  if (!token) return { ok: false as const, message: "Token Google Drive Apps Script belum dikonfigurasi di server." };

  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const response = await fetch(appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, registrationNumber, studentName: registration.full_name, batch: registration.batch, category: "bukti_pendaftaran", fileName: file.name, mimeType: file.type, base64 }),
    cache: "no-store",
  });
  const result = await response.json() as { ok?: boolean; message?: string; fileId?: string; webViewLink?: string; fileName?: string };
  if (!response.ok || !result.ok || !result.fileId || !result.webViewLink) return { ok: false as const, message: result.message || "File gagal disimpan ke Google Drive." };

  const { error } = await supabase.from("registrations").update({ proof_file_name: result.fileName || file.name, proof_drive_file_id: result.fileId, proof_drive_url: result.webViewLink }).eq("registration_number", registrationNumber);
  if (error) return { ok: false as const, message: `Metadata file gagal disimpan: ${error.message}` };
  return { ok: true as const, fileName: result.fileName || file.name, storagePath: result.webViewLink, proofUrl: result.webViewLink };
}

export type ParticipantDocument = {
  id: string;
  registration_number: string;
  document_type: string;
  file_name: string | null;
  drive_file_id: string | null;
  drive_url: string | null;
  status: "approved" | "pending_review" | "revision" | "rejected" | "not_uploaded";
  revision_number: number;
  revision_note: string | null;
};

export async function reviewParticipantDocument(id: string, status: "approved" | "rejected" | "revision", revisionNote?: string) {
  const supabase = getSupabaseAdminClient();
  const { data: document, error: lookupError } = await supabase.from("participant_documents").select("registration_number, document_type, revision_number").eq("id", id).single();
  if (lookupError || !document) return { ok: false as const, message: "Dokumen tidak ditemukan." };
  const cleanNote = status === "revision" ? revisionNote?.trim() || null : null;
  const { error } = await supabase.from("participant_documents").update({ status, revision_note: cleanNote, revision_number: status === "revision" ? document.revision_number + 1 : document.revision_number, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false as const, message: error.message };
  await writeAuditLog(`${status === "approved" ? "Menyetujui" : status === "rejected" ? "Menolak" : "Meminta revisi"} dokumen ${document.document_type}`, document.registration_number);
  const { data: registration } = await supabase.from("registrations").select("full_name, whatsapp_phone").eq("registration_number", document.registration_number).maybeSingle();
  if (registration?.whatsapp_phone) {
    const { sendDocumentReviewWhatsApp } = await import("@/lib/omnichat");
    await sendDocumentReviewWhatsApp({
      phone: registration.whatsapp_phone,
      participantName: registration.full_name ?? document.registration_number,
      registrationNumber: document.registration_number,
      documentType: document.document_type,
      status,
      revisionNote: cleanNote,
    });
  }
  return { ok: true as const };
}

export async function uploadParticipantDocument(registrationNumber: string, documentType: string, formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false as const, message: "Pilih file dokumen terlebih dahulu." };
  if (file.size > 10 * 1024 * 1024) return { ok: false as const, message: "Ukuran file maksimal 10 MB." };
  if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) return { ok: false as const, message: "Format file harus PDF, JPG, atau PNG." };

  const supabase = getSupabaseAdminClient();
  const { data: registration, error } = await supabase.from("registrations").select("full_name, batch").eq("registration_number", registrationNumber).single();
  if (error || !registration) return { ok: false as const, message: "Data peserta tidak ditemukan." };
  const { data: previous } = await supabase.from("participant_documents").select("revision_number").eq("registration_number", registrationNumber).eq("document_type", documentType).maybeSingle();
  const revisionNumber = previous?.revision_number || 0;
  const baseName = `${registration.full_name} - ${documentType}${revisionNumber > 0 ? ` - revisi ${revisionNumber}` : ""}`;
  const extension = file.name.includes(".") ? `.${file.name.split(".").pop()}` : "";
  const fileName = `${baseName}${extension}`;
  const appsScriptUrl = process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL;
  const token = process.env.GOOGLE_DRIVE_APPS_SCRIPT_TOKEN;
  if (!appsScriptUrl || !token) return { ok: false as const, message: "Integrasi Google Drive belum dikonfigurasi di server." };
  const response = await fetch(appsScriptUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, registrationNumber, studentName: registration.full_name, batch: registration.batch, category: "dokumen_peserta", fileName, mimeType: file.type, base64: Buffer.from(await file.arrayBuffer()).toString("base64") }), cache: "no-store" });
  const result = await response.json() as { ok?: boolean; message?: string; fileId?: string; webViewLink?: string; fileName?: string };
  if (!response.ok || !result.ok || !result.fileId || !result.webViewLink) return { ok: false as const, message: result.message || "File gagal disimpan ke Google Drive." };
  const { error: saveError } = await supabase.from("participant_documents").upsert({ registration_number: registrationNumber, document_type: documentType, file_name: result.fileName || fileName, drive_file_id: result.fileId, drive_url: result.webViewLink, status: "not_uploaded", revision_number: revisionNumber, uploaded_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { onConflict: "registration_number,document_type" });
  if (saveError) return { ok: false as const, message: saveError.message };
  return { ok: true as const, fileName: result.fileName || fileName };
}

export async function rejectRegistration(registrationNumber: string) {
  const supabase = getSupabaseAdminClient();
  const { data: registration, error: lookupError } = await supabase.from("registrations").select("id, status, full_name, whatsapp_phone").eq("registration_number", registrationNumber).single();
  if (lookupError || !registration) return { ok: false as const, message: "Registrasi tidak ditemukan." };
  if (registration.status === "approved") return { ok: false as const, message: "Registrasi sudah disetujui sebelumnya." };
  if (registration.status === "rejected") return { ok: false as const, message: "Registrasi sudah ditolak sebelumnya." };

  const { error } = await supabase.from("registrations").update({ status: "rejected" }).eq("id", registration.id).eq("status", registration.status);
  if (error) {
    console.error("Failed to reject registration", error);
    return { ok: false as const, message: "Status registrasi gagal diperbarui." };
  }
  await writeAuditLog("Menolak registrasi", registrationNumber);
  const whatsapp = await sendRegistrationRejectedWhatsApp({ phone: registration.whatsapp_phone, participantName: registration.full_name, registrationNumber });
  return { ok: true as const, whatsappSent: whatsapp.ok, whatsappMessage: whatsapp.ok ? undefined : whatsapp.message };
}

export async function approveRegistration(registrationNumber: string) {
  const supabase = getSupabaseAdminClient();
  const { data: registration, error: lookupError } = await supabase.from("registrations").select("id, email, nik, whatsapp_phone, status, full_name, batch, proof_file_name, proof_drive_file_id, proof_drive_url, proof_storage_path").eq("registration_number", registrationNumber).single();
  if (lookupError || !registration) return { ok: false as const, message: "Registrasi tidak ditemukan." };
  if (registration.status === "approved") return { ok: false as const, message: "Registrasi sudah disetujui sebelumnya." };
  if (registration.status === "rejected") return { ok: false as const, message: "Registrasi sudah ditolak sebelumnya." };
  if (!registration.proof_file_name && !registration.proof_drive_file_id && !registration.proof_drive_url && !registration.proof_storage_path) {
    return { ok: false as const, message: "Bukti pendaftaran harus diisi terlebih dahulu sebelum registrasi disetujui." };
  }

  const email = registration.email.trim().toLowerCase();
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({ email, password: defaultPassword, email_confirm: true });
  if (authError && authError.message.toLowerCase().includes("already been registered")) return { ok: false as const, message: "Email peserta sudah memiliki akun portal." };
  if (authError || !authUser.user) return { ok: false as const, message: authError?.message || "Akun portal gagal dibuat." };

  if (registration.proof_drive_file_id) {
    const appsScriptUrl = process.env.GOOGLE_DRIVE_APPS_SCRIPT_URL;
    const token = process.env.GOOGLE_DRIVE_APPS_SCRIPT_TOKEN;
    if (appsScriptUrl && token) {
      const moveResponse = await fetch(appsScriptUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, operation: "move_file", fileId: registration.proof_drive_file_id, targetRegistrationNumber: registrationNumber, targetStudentName: registration.full_name, batch: registration.batch, category: "bukti_pembayaran", fileName: registration.proof_file_name }), cache: "no-store" });
      const moveResult = await moveResponse.json() as { ok?: boolean; message?: string; fileId?: string; webViewLink?: string };
      if (!moveResponse.ok || !moveResult.ok) {
        await supabase.auth.admin.deleteUser(authUser.user.id);
        return { ok: false as const, message: moveResult.message || "Bukti pembayaran gagal dipindahkan ke folder peserta." };
      }
      await supabase.from("registrations").update({ proof_drive_file_id: moveResult.fileId, proof_drive_url: moveResult.webViewLink, proof_storage_path: moveResult.webViewLink }).eq("id", registration.id);
    }
  }
  const { error: updateError } = await supabase.from("registrations").update({ status: "approved", auth_user_id: authUser.user.id, must_change_password: true }).eq("id", registration.id);
  if (updateError) {
    await supabase.auth.admin.deleteUser(authUser.user.id);
    return { ok: false as const, message: `Status registrasi gagal diperbarui: ${updateError.message}` };
  }

  await writeAuditLog("Menyetujui registrasi", registrationNumber);
  const whatsapp = await sendRegistrationApprovedWhatsApp({ phone: registration.whatsapp_phone, participantName: registration.full_name, email, nik: registration.nik, temporaryPassword: defaultPassword });
  if (!whatsapp.ok) console.error("Registration approved but WhatsApp notification failed", whatsapp.message);
  return { ok: true as const, login: email, temporaryPassword: defaultPassword, nik: registration.nik, whatsappSent: whatsapp.ok };
}

export async function updateInternalNote(registrationNumber: string, note: string) {
  const { error } = await getSupabaseAdminClient()
    .from("registrations")
    .update({ internal_notes: note.trim() || null })
    .eq("registration_number", registrationNumber);

  if (error) {
    console.error("Failed to update internal note", error);
    return { ok: false as const, message: "Catatan internal gagal disimpan." };
  }

  return { ok: true as const };
}
