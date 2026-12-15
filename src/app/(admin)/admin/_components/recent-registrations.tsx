import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

const statusBadgeMap: Record<
  string,
  { label: string; variant: "warning" | "success" | "info" | "danger" | "default" }
> = {
  pending_review: { label: "Menunggu Review", variant: "warning" },
  approved: { label: "Disetujui", variant: "success" },
  needs_revision: { label: "Perlu Revisi", variant: "info" },
  rejected: { label: "Ditolak", variant: "danger" },
};

export async function RecentRegistrations() {
  const { data } = await getSupabaseAdminClient()
    .from("registrations")
    .select("id, registration_number, full_name, submitted_at, status")
    .order("submitted_at", { ascending: false })
    .limit(5);

  const items = data ?? [];

  return (
    <Card padding="none">
      <CardHeader className="border-b border-border px-5 py-4">
        <CardTitle>Registrasi Terbaru</CardTitle>
        <Link
          href="/admin/registrasi"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-background-alt"
        >
          Lihat Semua
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardHeader>

      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted">Belum ada data registrasi.</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((reg) => {
            const statusInfo = statusBadgeMap[reg.status] ?? {
              label: reg.status || "Menunggu Review",
              variant: "default" as const,
            };
            return (
              <Link
                key={reg.id}
                href={`/admin/registrasi/${reg.id}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-background-alt/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={reg.full_name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{reg.full_name}</p>
                    <p className="text-xs text-muted">
                      {reg.registration_number} · {formatDate(reg.submitted_at)}
                    </p>
                  </div>
                </div>

                <Badge variant={statusInfo.variant} dot>
                  {statusInfo.label}
                </Badge>
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
