"use server";

import { getSupabaseAdminClient, getSupabaseServerClient } from "@/lib/supabase/server";
import { staffInputSchema } from "@/lib/staff";

export type AdminNotification = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
};

export async function fetchAdminNotifications(): Promise<
  { ok: true; items: AdminNotification[] } | { ok: false; items: AdminNotification[] }
> {
  const admin = getSupabaseAdminClient();
  const { data, error } = await admin
    .from("notification_logs")
    .select("notification_number, template, recipient, channel, status, created_at, sent_at")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Failed to load admin notifications", error.message);
    return { ok: false, items: [] };
  }

  return {
    ok: true,
    items: (data ?? []).map((item) => ({
      id: item.notification_number,
      title: item.template || "Notifikasi baru",
      description: `${item.recipient} · ${item.channel} · ${item.status === "sent" ? "Terkirim" : "Gagal"}`,
      createdAt: new Date(item.created_at || item.sent_at).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    })),
  };
}

export async function updateCurrentStaffProfile(input: unknown) {
  const parsed = staffInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: "Data profil tidak valid." };

  const sessionClient = await getSupabaseServerClient();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) return { ok: false as const, message: "Sesi login tidak valid." };

  const admin = getSupabaseAdminClient();
  const { error } = await admin.from("staff").update({
    name: parsed.data.name,
    gender: parsed.data.gender,
    phone: parsed.data.phone,
    address: parsed.data.address,
  }).eq("auth_user_id", user.id);
  if (error) return { ok: false as const, message: "Profil gagal diperbarui." };
  return { ok: true as const };
}

export async function getCurrentStaffProfile() {
  const sessionClient = await getSupabaseServerClient();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) return null;

  const admin = getSupabaseAdminClient();
  const fields = "name, email, gender, phone, address, department, role, status";
  let { data: staff } = await admin
    .from("staff")
    .select(fields)
    .eq("auth_user_id", user.id)
    .maybeSingle();

  // Fall back to email when an older staff row has no auth_user_id link.
  if (!staff && user.email) {
    const result = await admin
      .from("staff")
      .select(fields)
      .eq("email", user.email)
      .maybeSingle();
    staff = result.data;
  }

  return {
    name: staff?.name || user.email?.split("@")[0] || "—",
    email: user.email || staff?.email || "—",
    gender: staff?.gender || "",
    phone: staff?.phone || "",
    address: staff?.address || "",
    department: staff?.department || "User",
    role: staff?.role || "",
    status: staff?.status || "active",
  };
}
