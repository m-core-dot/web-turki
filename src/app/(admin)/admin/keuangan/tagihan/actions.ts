"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { sendParticipantBillWhatsApp } from "@/lib/omnichat";

export type BillItemInput = {
  itemKey: string;
  label: string;
  amount: number;
};

export type ParticipantBillRecord = {
  id: string;
  billNumber: string;
  title: string;
  totalAmount: number;
  dueDate: string | null;
  notes: string | null;
  status: "unpaid" | "waiting_verification" | "verified" | "rejected";
  proofFileName: string | null;
  proofUrl: string | null;
  proofUploadedAt: string | null;
  items: Array<{ id: string; itemKey: string; label: string; amount: number }>;
};

export type AcceptedParticipantBillingRow = {
  applicationId: string;
  applicationNumber: string;
  registrationNumber: string;
  participantName: string;
  whatsappPhone: string | null;
  university: string;
  intake: string;
  acceptedMajor: string | null;
  bill: ParticipantBillRecord | null;
};

export async function fetchAcceptedParticipantsForBilling() {
  const admin = getSupabaseAdminClient();
  const { data: apps, error } = await admin
    .from("university_applications")
    .select(
      "id, application_number, registration_number, accepted_major, submitted_at, registrations(full_name, whatsapp_phone), intakes(name, universities(name))"
    )
    .eq("status", "accepted")
    .order("submitted_at", { ascending: false });

  if (error) {
    return { ok: false as const, message: error.message, data: [] as AcceptedParticipantBillingRow[] };
  }

  const appIds = (apps ?? []).map((item) => item.id);
  const billsByAppId = new Map<string, ParticipantBillRecord>();

  if (appIds.length > 0) {
    const { data: bills, error: billsError } = await admin
      .from("participant_bills")
      .select(
        "id, bill_number, application_id, title, total_amount, due_date, notes, status, proof_file_name, proof_url, proof_uploaded_at, participant_bill_items(id, item_key, label, amount, sort_order)"
      )
      .in("application_id", appIds)
      .order("created_at", { ascending: false });

    if (billsError) {
      return { ok: false as const, message: billsError.message, data: [] as AcceptedParticipantBillingRow[] };
    }

    for (const bill of bills ?? []) {
      if (!bill.application_id || billsByAppId.has(bill.application_id)) continue;
      const rawItems = Array.isArray(bill.participant_bill_items) ? bill.participant_bill_items : [];
      const sortedItems = [...rawItems]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((it) => ({
          id: it.id,
          itemKey: it.item_key,
          label: it.label,
          amount: Number(it.amount ?? 0),
        }));

      billsByAppId.set(bill.application_id, {
        id: bill.id,
        billNumber: bill.bill_number,
        title: bill.title,
        totalAmount: Number(bill.total_amount ?? 0),
        dueDate: bill.due_date,
        notes: bill.notes,
        status: bill.status as ParticipantBillRecord["status"],
        proofFileName: bill.proof_file_name,
        proofUrl: bill.proof_url,
        proofUploadedAt: bill.proof_uploaded_at,
        items: sortedItems,
      });
    }
  }

  const rows: AcceptedParticipantBillingRow[] = (apps ?? []).map((item) => {
    const registration = Array.isArray(item.registrations) ? item.registrations[0] : item.registrations;
    const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes;
    const university = intake?.universities
      ? Array.isArray(intake.universities)
        ? intake.universities[0]
        : intake.universities
      : null;

    return {
      applicationId: item.id,
      applicationNumber: item.application_number || item.id,
      registrationNumber: item.registration_number,
      participantName: registration?.full_name ?? item.registration_number,
      whatsappPhone: registration?.whatsapp_phone ?? null,
      university: university?.name ?? "Universitas",
      intake: intake?.name && intake.name !== "Belum ditentukan" ? intake.name : "Primer",
      acceptedMajor: item.accepted_major ?? null,
      bill: billsByAppId.get(item.id) ?? null,
    };
  });

  return { ok: true as const, data: rows };
}

export async function saveParticipantBill(input: {
  billId?: string;
  applicationId: string;
  registrationNumber: string;
  participantName: string;
  universityName: string;
  acceptedMajor?: string | null;
  whatsappPhone?: string | null;
  title: string;
  dueDate?: string | null;
  notes?: string | null;
  items: BillItemInput[];
  sendWhatsApp: boolean;
}) {
  const cleanItems = input.items
    .map((item) => ({
      itemKey: item.itemKey || "custom",
      label: item.label.trim(),
      amount: Number(item.amount),
    }))
    .filter((item) => item.label.length > 0 && Number.isFinite(item.amount) && item.amount > 0);

  if (cleanItems.length === 0) {
    return { ok: false as const, message: "Tambahkan minimal satu item biaya dengan nominal lebih dari 0." };
  }

  const totalAmount = cleanItems.reduce((sum, item) => sum + item.amount, 0);
  const admin = getSupabaseAdminClient();
  const now = new Date().toISOString();

  let targetBillId = input.billId;
  let billNumber = "";
  let invoiceId: string | null = null;
  let invoiceNumber = "";

  if (targetBillId) {
    const { data: updated, error } = await admin
      .from("participant_bills")
      .update({
        title: input.title.trim() || "Tagihan Daftar Ulang & Keberangkatan",
        total_amount: totalAmount,
        due_date: input.dueDate || null,
        notes: input.notes?.trim() || null,
        updated_at: now,
      })
      .eq("id", targetBillId)
      .select("id, bill_number, invoice_id")
      .single();

    if (error || !updated) {
      return { ok: false as const, message: error?.message || "Tagihan gagal diperbarui." };
    }
    billNumber = updated.bill_number;
    invoiceId = updated.invoice_id ?? null;
    await admin.from("participant_bill_items").delete().eq("bill_id", targetBillId);
  } else {
    const rpc = await admin.rpc("next_participant_bill_number");
    if (rpc.error || !rpc.data) {
      return { ok: false as const, message: rpc.error?.message || "Gagal membuat nomor tagihan." };
    }
    billNumber = String(rpc.data);

    const { data: inserted, error } = await admin
      .from("participant_bills")
      .insert({
        bill_number: billNumber,
        application_id: input.applicationId,
        registration_number: input.registrationNumber,
        participant_name: input.participantName,
        university_name: input.universityName,
        accepted_major: input.acceptedMajor ?? null,
        title: input.title.trim() || "Tagihan Daftar Ulang & Keberangkatan",
        total_amount: totalAmount,
        due_date: input.dueDate || null,
        notes: input.notes?.trim() || null,
        status: "unpaid",
        updated_at: now,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      return { ok: false as const, message: error?.message || "Tagihan gagal dibuat." };
    }
    targetBillId = inserted.id;
  }

  const { error: itemsError } = await admin.from("participant_bill_items").insert(
    cleanItems.map((item, idx) => ({
      bill_id: targetBillId,
      item_key: item.itemKey,
      label: item.label,
      amount: item.amount,
      sort_order: idx,
    }))
  );

  if (itemsError) {
    return { ok: false as const, message: itemsError.message };
  }

  // Create or sync the official invoice (INV-...) so the participant receives a verifiable link.
  const programLabel = [input.universityName, input.acceptedMajor].filter(Boolean).join(" - ") || input.title;
  if (invoiceId) {
    const { data: updatedInvoice, error: invUpdateError } = await admin
      .from("invoices")
      .update({
        participant_name: input.participantName,
        program: programLabel,
        total_amount: totalAmount,
        updated_at: now,
      })
      .eq("id", invoiceId)
      .select("id, invoice_number")
      .single();

    if (invUpdateError || !updatedInvoice) {
      return { ok: false as const, message: invUpdateError?.message || "Invoice gagal diperbarui." };
    }
    invoiceNumber = updatedInvoice.invoice_number;
    await admin.from("invoice_items").delete().eq("invoice_id", invoiceId);
  } else {
    const { data: createdInvoice, error: invCreateError } = await admin
      .from("invoices")
      .insert({
        participant_name: input.participantName,
        program: programLabel,
        total_amount: totalAmount,
        status: "unpaid",
      })
      .select("id, invoice_number")
      .single();

    if (invCreateError || !createdInvoice) {
      return { ok: false as const, message: invCreateError?.message || "Invoice gagal dibuat." };
    }
    invoiceId = createdInvoice.id;
    invoiceNumber = createdInvoice.invoice_number;

    await admin
      .from("participant_bills")
      .update({ invoice_id: invoiceId, updated_at: now })
      .eq("id", targetBillId);
  }

  const { error: invItemsError } = await admin.from("invoice_items").insert(
    cleanItems.map((item) => ({
      invoice_id: invoiceId,
      detail: item.label,
      price: item.amount,
    }))
  );

  if (invItemsError) {
    return { ok: false as const, message: invItemsError.message };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://portal-turki.vercel.app";
  const invoiceUrl = `${appUrl}/invoice/verify/${encodeURIComponent(invoiceNumber)}`;

  if (input.sendWhatsApp && input.whatsappPhone) {
    await sendParticipantBillWhatsApp({
      phone: input.whatsappPhone,
      participantName: input.participantName,
      registrationNumber: input.registrationNumber,
      billNumber,
      invoiceNumber,
      invoiceUrl,
      university: input.universityName,
      acceptedMajor: input.acceptedMajor,
      items: cleanItems.map((it) => ({ label: it.label, amount: it.amount })),
      totalAmount,
      dueDate: input.dueDate || null,
      notes: input.notes || null,
    });
  }

  revalidatePath("/admin/keuangan/tagihan");
  revalidatePath("/admin/invoice");
  revalidatePath("/portal/pembayaran");
  return { ok: true as const, billNumber, invoiceNumber };
}

export async function verifyParticipantBill(billId: string, status: "verified" | "rejected") {
  const admin = getSupabaseAdminClient();
  const now = new Date().toISOString();
  const { data: updatedBill, error } = await admin
    .from("participant_bills")
    .update({
      status,
      verified_at: status === "verified" ? now : null,
      updated_at: now,
    })
    .eq("id", billId)
    .select("id, bill_number, registration_number, participant_name, title, invoice_id, invoices(invoice_number)")
    .maybeSingle();

  if (error || !updatedBill) {
    return { ok: false as const, message: error?.message || "Tagihan tidak ditemukan." };
  }

  if (updatedBill.invoice_id) {
    await admin
      .from("invoices")
      .update({ status: status === "verified" ? "verified" : "unpaid", updated_at: now })
      .eq("id", updatedBill.invoice_id);
  }

  const { data: registration } = await admin
    .from("registrations")
    .select("whatsapp_phone, full_name")
    .eq("registration_number", updatedBill.registration_number)
    .maybeSingle();

  if (registration?.whatsapp_phone) {
    const participantName = registration.full_name || updatedBill.participant_name;
    if (status === "verified") {
      const linkedInvoice = Array.isArray(updatedBill.invoices)
        ? updatedBill.invoices[0]
        : updatedBill.invoices;
      const invoiceNumber = linkedInvoice?.invoice_number || updatedBill.bill_number;
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://portal-turki.vercel.app";
      const { sendInvoiceWhatsApp } = await import("@/lib/omnichat");
      await sendInvoiceWhatsApp({
        phone: registration.whatsapp_phone,
        participantName,
        invoiceNumber,
        invoiceUrl: `${appUrl}/invoice/verify/${encodeURIComponent(invoiceNumber)}`,
        registrationNumber: updatedBill.registration_number,
      });
    } else {
      const { sendParticipantBillRejectedWhatsApp } = await import("@/lib/omnichat");
      await sendParticipantBillRejectedWhatsApp({
        phone: registration.whatsapp_phone,
        participantName,
        registrationNumber: updatedBill.registration_number,
        billNumber: updatedBill.bill_number,
        title: updatedBill.title,
      });
    }
  }

  revalidatePath("/admin/keuangan");
  revalidatePath("/admin/keuangan/tagihan");
  revalidatePath("/admin/invoice");
  revalidatePath("/portal/pembayaran");
  return { ok: true as const };
}
