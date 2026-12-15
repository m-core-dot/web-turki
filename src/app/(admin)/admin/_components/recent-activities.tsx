import {
  UserPlus,
  FileText,
  Send,
  Wallet,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

type ActivityKind = "registration" | "document" | "application" | "payment" | "system";

const typeConfig: Record<ActivityKind, { icon: LucideIcon; color: string; bg: string }> = {
  registration: { icon: UserPlus, color: "text-primary-700", bg: "bg-primary-50" },
  document: { icon: FileText, color: "text-info-700", bg: "bg-info-50" },
  application: { icon: Send, color: "text-accent-700", bg: "bg-accent-50" },
  payment: { icon: Wallet, color: "text-success-700", bg: "bg-success-50" },
  system: { icon: Settings, color: "text-muted", bg: "bg-background-alt" },
};

function resolveActivityKind(action: string, metadata: unknown): ActivityKind {
  const type = typeof metadata === "object" && metadata !== null && "type" in metadata
    ? String((metadata as { type?: unknown }).type ?? "")
    : "";
  const lower = `${type} ${action}`.toLowerCase();
  if (lower.includes("dokumen") || lower.includes("document")) return "document";
  if (lower.includes("aplikasi") || lower.includes("application")) return "application";
  if (lower.includes("bayar") || lower.includes("payment") || lower.includes("invoice") || lower.includes("tagihan")) return "payment";
  if (lower.includes("registrasi") || lower.includes("peserta")) return "registration";
  return "system";
}

function formatRelativeTime(value: string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(value)
  );
}

export async function RecentActivities() {
  const { data } = await getSupabaseAdminClient()
    .from("audit_logs")
    .select("id, actor_name, action, target, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const items = data ?? [];

  return (
    <Card padding="none">
      <CardHeader className="border-b border-border px-5 py-4">
        <CardTitle>Aktivitas Terbaru</CardTitle>
      </CardHeader>

      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted">Belum ada aktivitas tercatat.</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((activity) => {
            const kind = resolveActivityKind(activity.action, activity.metadata);
            const config = typeConfig[kind];
            const Icon = config.icon;

            return (
              <div key={activity.id} className="flex gap-3 px-5 py-3.5">
                <div
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    config.bg
                  )}
                >
                  <Icon className={cn("h-4 w-4", config.color)} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{activity.actor_name || "Sistem"}</span>{" "}
                    {activity.action}{" "}
                    {activity.target && <span className="font-medium">{activity.target}</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{formatRelativeTime(activity.created_at)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
