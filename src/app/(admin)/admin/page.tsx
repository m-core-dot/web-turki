import { Suspense } from "react";
import { connection } from "next/server";
import { StatsSection } from "./_components/stats-section";
import { RecentRegistrations } from "./_components/recent-registrations";
import { RecentActivities } from "./_components/recent-activities";
import { ApplicationOverview } from "./_components/application-overview";

async function DashboardContent() {
  await connection();
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Selamat Datang, Admin 👋
        </h1>
        <p className="mt-1 text-sm text-muted">
          Berikut ringkasan aktivitas MTAS hari ini — {todayLabel}
        </p>
      </div>

      <StatsSection />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <RecentRegistrations />
        </div>

        <div className="lg:col-span-2">
          <RecentActivities />
        </div>
      </div>

      <ApplicationOverview />
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-background-alt" />}>
      <DashboardContent />
    </Suspense>
  );
}

