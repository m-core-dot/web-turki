const OMNICHAT_ENDPOINT = "https://app.omnichat.id/api/whatsapp/send-message";

function normalizeWhatsAppPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

function buildApprovedMessage(input: { participantName: string; email: string; nik: string; temporaryPassword: string }) {
  return `Assalamu'alaikum! 😊\n\nTerima kasih telah menunggu. Kami informasikan bahwa formulir pendaftaran Anda telah DISETUJUI. 🎉\n\nSelanjutnya, silakan login ke akun peserta Mumtaza Turkiye untuk melengkapi berkas persyaratan dan melanjutkan proses pendaftaran kampus di Turki.\n\n🔗 Link Login: https://portal-turki.vercel.app/login/peserta\n\nGunakan:\n- Email / NIK: ${input.email} / ${input.nik}\n- Password: ${input.temporaryPassword}\n\nMohon segera login dan lengkapi data serta berkas yang diperlukan.\n\nTerima kasih telah mempercayakan proses kuliah ke Turki bersama Mumtaza. 🇹🇷`;
}

async function sendText(input: { phone: string; text: string; recipient: string; template: string; registrationNumber?: string }) {
  const apiKey = process.env.OMNICHAT_API_KEY;
  const deviceKey = process.env.OMNICHAT_DEVICE_KEY;
  const phone = normalizeWhatsAppPhone(input.phone);
  const log = async (status: "sent" | "failed", errorMessage?: string, messageId?: string) => {
    const { getSupabaseAdminClient } = await import("@/lib/supabase/server");
    const { error } = await getSupabaseAdminClient().from("notification_logs").insert({ recipient: input.recipient, template: input.template, channel: "WhatsApp", status, registration_number: input.registrationNumber, error_message: errorMessage, message_id: messageId });
    if (error) console.error("Failed to save notification log", error.message);
  };
  if (!apiKey || !deviceKey) { await log("failed", "Konfigurasi Omnichat belum tersedia."); return { ok: false as const, message: "Konfigurasi Omnichat belum tersedia." }; }
  if (!phone || phone.length < 10) { await log("failed", "Nomor WhatsApp peserta tidak valid."); return { ok: false as const, message: "Nomor WhatsApp peserta tidak valid." }; }
  try {
    const response = await fetch(OMNICHAT_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ api_key: apiKey, device_key: deviceKey, phone, type: "text", text: input.text }), cache: "no-store" });
    const result = await response.json() as { status?: boolean; message?: string };
    if (!response.ok || result.status !== true) { await log("failed", result.message || "Pesan WhatsApp gagal dikirim."); return { ok: false as const, message: result.message || "Pesan WhatsApp gagal dikirim." }; }
    await log("sent", undefined, (result as { message_id?: string }).message_id);
    return { ok: true as const };
  } catch { await log("failed", "Pesan WhatsApp gagal dikirim."); return { ok: false as const, message: "Pesan WhatsApp gagal dikirim." }; }
}

export async function sendRegistrationWhatsApp(input: { phone: string; participantName: string }) {
  const text = `Terima kasih ${input.participantName}, formulir pendaftaran Kuliah Di Turki Anda telah berhasil dikirim! 😊\n\nSelanjutnya, data pendaftaran akan ditinjau oleh Admin Mumtaza Turkiye dalam waktu maksimal 1 × 24 jam.\n\nMohon menunggu informasi selanjutnya melalui WhatsApp. Terima kasih atas kepercayaannya kepada Mumtaza Turkiye. 🇹🇷`;
  return sendText({ phone: input.phone, text, recipient: input.participantName, template: "Formulir berhasil dikirim" });
}

export async function sendRegistrationApprovedWhatsApp(input: { phone: string; participantName: string; email: string; nik: string; temporaryPassword: string }) {
  return sendText({ phone: input.phone, text: buildApprovedMessage(input), recipient: input.participantName, template: "Formulir disetujui" });
}

export async function sendInvoiceWhatsApp(input: { phone: string; participantName: string; invoiceNumber: string; invoiceUrl: string; registrationNumber?: string }) {
  const text = `Assalamu'alaikum ${input.participantName}! 😊\n\nPembayaran Anda telah berhasil diverifikasi oleh Mumtaza Turkiye. Invoice pembayaran sudah tersedia.\n\nNomor Invoice: ${input.invoiceNumber}\n\nLihat dan download invoice:\n${input.invoiceUrl}\n\nTerima kasih telah mempercayakan proses kuliah di Turki bersama Mumtaza Turkiye. 🇹🇷`;
  return sendText({ phone: input.phone, text, recipient: input.participantName, template: "Invoice pembayaran terverifikasi", registrationNumber: input.registrationNumber });
}

export async function sendTestWhatsApp(phone: string) {
  return sendText({ phone, recipient: "Test WhatsApp", template: "Test pesan WhatsApp", text: "Ini adalah pesan test notifikasi WhatsApp dari MTAS. Jika pesan ini diterima, integrasi Omnichat berhasil terhubung." });
}
