import { Suspense } from "react";
import { NotificationTable } from "./notification-table";
import { fetchNotificationLogs } from "./actions";

async function NotificationContent() {
  const result = await fetchNotificationLogs();
  return <NotificationTable data={result.data} error={result.error} />;
}

export default function NotifikasiPage() {
  return <Suspense fallback={<div className="space-y-6"><div className="h-10 w-64 animate-pulse rounded-lg bg-background-alt" /><div className="h-96 animate-pulse rounded-xl border border-border bg-surface" /></div>}><NotificationContent /></Suspense>;
}



