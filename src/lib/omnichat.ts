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

export async function sendRegistrationRejectedWhatsApp(input: { phone: string; participantName: string; registrationNumber: string }) {
  const text = `Assalamu'alaikum ${input.participantName},\n\nMohon maaf, formulir pendaftaran Anda (${input.registrationNumber}) belum dapat kami terima dan dinyatakan *DITOLAK* oleh tim Mumtaza Turkiye. ❌\n\nSilakan hubungi tim Mumtaza Turkiye untuk informasi lebih lanjut.\n\nTerima kasih. 🇹🇷`;
  return sendText({ phone: input.phone, text, recipient: input.participantName, template: "Formulir ditolak", registrationNumber: input.registrationNumber });
}

export async function sendInvoiceWhatsApp(input: { phone: string; participantName: string; invoiceNumber: string; invoiceUrl: string; registrationNumber?: string }) {
  const text = `Assalamu'alaikum ${input.participantName}! 😊\n\nPembayaran Anda telah berhasil diverifikasi oleh Mumtaza Turkiye. Invoice pembayaran sudah tersedia.\n\nNomor Invoice: ${input.invoiceNumber}\n\nLihat dan download invoice:\n${input.invoiceUrl}\n\nTerima kasih telah mempercayakan proses kuliah di Turki bersama Mumtaza Turkiye. 🇹🇷`;
  return sendText({ phone: input.phone, text, recipient: input.participantName, template: "Invoice pembayaran terverifikasi", registrationNumber: input.registrationNumber });
}

export async function sendDocumentReviewWhatsApp(input: {
  phone: string;
  participantName: string;
  registrationNumber: string;
  documentType: string;
  status: "approved" | "rejected" | "revision";
  revisionNote?: string | null;
}) {
  const portalUrl = "https://portal-turki.vercel.app/portal/dokumen";
  if (input.status === "approved") {
    const text = `Assalamu'alaikum ${input.participantName}! 😊\n\nDokumen *${input.documentType}* Anda (${input.registrationNumber}) telah *DISETUJUI* oleh tim Mumtaza Turkiye. ✅\n\nSilakan pantau progres pendaftaran Anda di portal peserta:\n${portalUrl}\n\nTerima kasih. 🇹🇷`;
    return sendText({
      phone: input.phone,
      text,
      recipient: input.participantName,
      template: "Dokumen disetujui",
      registrationNumber: input.registrationNumber,
    });
  }

  if (input.status === "rejected") {
    const text = `Assalamu'alaikum ${input.participantName},\n\nMohon maaf, dokumen *${input.documentType}* Anda (${input.registrationNumber}) *DITOLAK* oleh tim Mumtaza Turkiye. ❌\n\nSilakan periksa kembali dan unggah dokumen yang sesuai melalui portal peserta:\n${portalUrl}\n\nTerima kasih. 🇹🇷`;
    return sendText({
      phone: input.phone,
      text,
      recipient: input.participantName,
      template: "Dokumen ditolak",
      registrationNumber: input.registrationNumber,
    });
  }

  const trimmedNote = input.revisionNote?.trim();
  const noteSection = trimmedNote ? `\n\n*Catatan revisi:*\n${trimmedNote}` : "";
  const text = `Assalamu'alaikum ${input.participantName},\n\nDokumen *${input.documentType}* Anda (${input.registrationNumber}) memerlukan *REVISI*. 📝${noteSection}\n\nSilakan unggah ulang dokumen yang telah diperbaiki melalui portal peserta:\n${portalUrl}\n\nTerima kasih. 🇹🇷`;
  return sendText({
    phone: input.phone,
    text,
    recipient: input.participantName,
    template: "Revisi dokumen diminta",
    registrationNumber: input.registrationNumber,
  });
}

export async function sendApplicationStatusWhatsApp(input: {
  phone: string;
  participantName: string;
  registrationNumber: string;
  applicationNumber: string;
  university: string;
  intake?: string;
  status: "submitted" | "under_review" | "sent_to_university" | "accepted" | "rejected";
  acceptedMajor?: string;
}) {
  const detailUrl = `https://portal-turki.vercel.app/portal/aplikasi/${input.applicationNumber}`;
  const intakeLabel = input.intake && input.intake !== "Belum ditentukan" ? ` (${input.intake})` : "";
  const majorLabel = input.acceptedMajor?.trim();

  const statusCopy: Record<typeof input.status, { template: string; body: string }> = {
    submitted: {
      template: "Aplikasi diajukan",
      body: `Status aplikasi Anda ke *${input.university}*${intakeLabel} saat ini: *DIAJUKAN* dan menunggu review tim Mumtaza Turkiye.`,
    },
    under_review: {
      template: "Aplikasi sedang direview",
      body: `Aplikasi Anda ke *${input.university}*${intakeLabel} saat ini *SEDANG DIREVIEW* oleh tim Mumtaza Turkiye. 🔍`,
    },
    sent_to_university: {
      template: "Aplikasi dikirim ke universitas",
      body: `Kabar baik! Aplikasi Anda ke *${input.university}*${intakeLabel} telah *DIKIRIM KE UNIVERSITAS*. 📨\n\nMohon menunggu pengumuman hasil seleksi resmi dari universitas.`,
    },
    accepted: {
      template: "Aplikasi diterima",
      body: majorLabel
        ? `Selamat! 🎉 Anda dinyatakan *DITERIMA* di *${input.university}*${intakeLabel} pada jurusan *${majorLabel}*.`
        : `Selamat! 🎉 Anda dinyatakan *DITERIMA* di *${input.university}*${intakeLabel}.`,
    },
    rejected: {
      template: "Aplikasi ditolak",
      body: `Mohon maaf, hasil seleksi aplikasi Anda ke *${input.university}*${intakeLabel} dinyatakan *TIDAK LOLOS*.\n\nTetap semangat! Anda masih dapat mendaftar ke kampus pilihan lainnya melalui portal peserta.`,
    },
  };

  const { template, body } = statusCopy[input.status];
  const text = `Assalamu'alaikum ${input.participantName},\n\n${body}\n\nNomor Aplikasi: ${input.applicationNumber}\nLihat detail progres:\n${detailUrl}\n\nTerima kasih telah mempercayakan proses kuliah ke Turki bersama Mumtaza Turkiye. 🇹🇷`;

  return sendText({
    phone: input.phone,
    text,
    recipient: input.participantName,
    template,
    registrationNumber: input.registrationNumber,
  });
}

export async function sendParticipantBillWhatsApp(input: {
  phone: string;
  participantName: string;
  registrationNumber: string;
  billNumber: string;
  invoiceNumber?: string;
  invoiceUrl?: string;
  university?: string | null;
  acceptedMajor?: string | null;
  items: Array<{ label: string; amount: number }>;
  totalAmount: number;
  dueDate?: string | null;
  notes?: string | null;
}) {
  const formatRp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
  const itemLines = input.items.map((item) => `- ${item.label}: ${formatRp(item.amount)}`).join("\n");
  const campusInfo = [input.university, input.acceptedMajor].filter(Boolean).join(" — ");
  const dueLine = input.dueDate
    ? `\nJatuh tempo: ${new Date(input.dueDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
    : "";
  const invoiceLine = input.invoiceNumber && input.invoiceUrl
    ? `\n\n*Nomor Invoice:* ${input.invoiceNumber}\nLihat & download invoice:\n${input.invoiceUrl}`
    : "";
  const noteLine = input.notes?.trim() ? `\n\nCatatan:\n${input.notes.trim()}` : "";

  const text = `Assalamu'alaikum ${input.participantName}! 😊\n\nTagihan pembayaran lanjutan Anda (${input.billNumber})${campusInfo ? ` untuk *${campusInfo}*` : ""} telah tersedia.\n\n*Rincian Tagihan:*\n${itemLines}\n\n*Total Tagihan: ${formatRp(input.totalAmount)}*${dueLine}${invoiceLine}${noteLine}\n\nSilakan lakukan pembayaran dan unggah bukti bayar melalui portal peserta:\nhttps://portal-turki.vercel.app/portal/pembayaran\n\nTerima kasih. 🇹🇷`;

  return sendText({
    phone: input.phone,
    text,
    recipient: input.participantName,
    template: "Tagihan peserta diterima",
    registrationNumber: input.registrationNumber,
  });
}

export async function sendParticipantBillRejectedWhatsApp(input: {
  phone: string;
  participantName: string;
  registrationNumber: string;
  billNumber: string;
  title?: string | null;
}) {
  const text = `Assalamu'alaikum ${input.participantName},\n\nMohon maaf, bukti pembayaran untuk tagihan *${input.billNumber}*${input.title ? ` (${input.title})` : ""} belum dapat kami verifikasi (ditolak). ❌\n\nSilakan periksa kembali bukti transfer Anda dan unggah ulang melalui portal peserta:\nhttps://portal-turki.vercel.app/portal/pembayaran\n\nTerima kasih. 🇹🇷`;

  return sendText({
    phone: input.phone,
    text,
    recipient: input.participantName,
    template: "Bukti tagihan ditolak",
    registrationNumber: input.registrationNumber,
  });
}

export async function sendTestWhatsApp(phone: string) {
  return sendText({ phone, recipient: "Test WhatsApp", template: "Test pesan WhatsApp", text: "Ini adalah pesan test notifikasi WhatsApp dari MTAS. Jika pesan ini diterima, integrasi Omnichat berhasil terhubung." });
}
