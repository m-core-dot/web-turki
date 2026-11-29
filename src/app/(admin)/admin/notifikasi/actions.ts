"use server";

import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { sendTestWhatsApp } from "@/lib/omnichat";

export type NotificationLog = {
  id: string;
  recipient: string;
  template: string;
  channel: string;
  sentAt: string;
  status: "sent" | "failed";
};

export async function sendTestWhatsAppAction(phone: string) {
  const result = await sendTestWhatsApp(phone);
  return result.ok ? { ok: true as const } : { ok: false as const, message: result.message };
}

export async function fetchNotificationLogs(): Promise<{ data: NotificationLog[]; error?: string }> {
  const { data, error } = await getSupabaseAdminClient()
    .from("notification_logs")
    .select("notification_number, recipient, template, channel, sent_at, status")
    .order("sent_at", { ascending: false });
  if (error) return { data: [], error: error.message };
  return {
    data: (data ?? []).map((item) => ({
      id: item.notification_number,
      recipient: item.recipient,
      template: item.template,
      channel: item.channel,
      sentAt: new Date(item.sent_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
      status: item.status as NotificationLog["status"],
    })),
  };
}
