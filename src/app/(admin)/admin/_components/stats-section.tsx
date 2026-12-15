import {
  UserPlus,
  Clock,
  FileSearch,
  GraduationCap,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

type StatItem = {
  label: string;
  value: number;
  change?: string;
  positive?: boolean;
  Icon: LucideIcon;
};

function StatCard({ stat }: { stat: StatItem }) {
  const { Icon } = stat;

  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted">{stat.label}</p>
          <p className="text-2xl font-bold tabular-nums text-foreground">
            {stat.value.toLocaleString("id-ID")}
          </p>
          {stat.change && (
            <div className="flex items-center gap-1">
              {stat.positive && <TrendingUp className="h-3.5 w-3.5 text-success-600" />}
              <span className={stat.positive ? "text-xs text-success-600" : "text-xs text-muted"}>
                {stat.change}
              </span>
            </div>
          )}
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50">
          <Icon className="h-5 w-5 text-primary-700" />
        </div>
      </div>
    </Card>
  );
}

export async function StatsSection() {
  const admin = getSupabaseAdminClient();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

  const [
    { count: totalRegistrations },
    { count: monthlyRegistrations },
    { count: pendingRegistrations },
    { count: todayPendingRegistrations },
    { count: pendingDocuments },
    { data: applications },
  ] = await Promise.all([
    admin.from("registrations").select("id", { count: "exact", head: true }),
    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .gte("submitted_at", startOfMonth),
    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_review"),
    admin
      .from("registrations")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_review")
      .gte("submitted_at", startOfDay),
    admin
      .from("participant_documents")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_review")
      .not("file_name", "is", null),
    admin.from("university_applications").select("id, intakes(university_id)"),
  ]);

  const universityIds = new Set<string>();
  for (const app of applications ?? []) {
    const intake = Array.isArray(app.intakes) ? app.intakes[0] : app.intakes;
    if (intake?.university_id) universityIds.add(intake.university_id);
  }

  const stats: StatItem[] = [
    {
      label: "Total Registrasi",
      value: totalRegistrations ?? 0,
      change: `+${monthlyRegistrations ?? 0} bulan ini`,
      positive: (monthlyRegistrations ?? 0) > 0,
      Icon: UserPlus,
    },
    {
      label: "Menunggu Review",
      value: pendingRegistrations ?? 0,
      change: `${todayPendingRegistrations ?? 0} baru hari ini`,
      Icon: Clock,
    },
    {
      label: "Dokumen Perlu Diperiksa",
      value: pendingDocuments ?? 0,
      change: "Antrean verifikasi dokumen",
      Icon: FileSearch,
    },
    {
      label: "Aplikasi Berjalan",
      value: (applications ?? []).length,
      change: `${universityIds.size} universitas`,
      Icon: GraduationCap,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <StatCard key={stat.label} stat={stat} />
      ))}
    </div>
  );
}
