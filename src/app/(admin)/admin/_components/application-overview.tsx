import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

type SummaryRow = {
  university: string;
  total: number;
  submitted: number;
  underReview: number;
  accepted: number;
  rejected: number;
};

export async function ApplicationOverview() {
  const { data } = await getSupabaseAdminClient()
    .from("university_applications")
    .select("status, intakes(universities(name))");

  const map = new Map<string, SummaryRow>();

  for (const item of data ?? []) {
    const intake = Array.isArray(item.intakes) ? item.intakes[0] : item.intakes;
    const university = intake?.universities
      ? Array.isArray(intake.universities)
        ? intake.universities[0]
        : intake.universities
      : null;
    const universityName = university?.name ?? "Universitas Lainnya";

    const current = map.get(universityName) ?? {
      university: universityName,
      total: 0,
      submitted: 0,
      underReview: 0,
      accepted: 0,
      rejected: 0,
    };

    current.total += 1;
    if (item.status === "submitted") current.submitted += 1;
    else if (item.status === "under_review" || item.status === "sent_to_university") current.underReview += 1;
    else if (item.status === "accepted") current.accepted += 1;
    else if (item.status === "rejected") current.rejected += 1;

    map.set(universityName, current);
  }

  const rows = Array.from(map.values()).sort((a, b) => b.total - a.total);

  return (
    <Card padding="none">
      <CardHeader className="border-b border-border px-5 py-4">
        <div>
          <CardTitle>Status Aplikasi Universitas</CardTitle>
          <CardDescription className="mt-0.5">
            Ringkasan aplikasi peserta ke universitas mitra
          </CardDescription>
        </div>
      </CardHeader>

      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted">Belum ada aplikasi universitas.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-background-alt/50">
                <th className="px-5 py-3 font-medium text-muted">Universitas</th>
                <th className="px-5 py-3 text-center font-medium text-muted">Total</th>
                <th className="px-5 py-3 text-center font-medium text-muted">Dikirim</th>
                <th className="px-5 py-3 text-center font-medium text-muted">Review</th>
                <th className="px-5 py-3 text-center font-medium text-muted">Diterima</th>
                <th className="px-5 py-3 text-center font-medium text-muted">Ditolak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((app) => (
                <tr key={app.university} className="transition-colors hover:bg-background-alt/30">
                  <td className="px-5 py-3.5 font-medium text-foreground">{app.university}</td>
                  <td className="px-5 py-3.5 text-center tabular-nums text-foreground">{app.total}</td>
                  <td className="px-5 py-3.5 text-center">
                    <Badge variant="info">{app.submitted}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <Badge variant="warning">{app.underReview}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <Badge variant="success">{app.accepted}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <Badge variant="danger">{app.rejected}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
