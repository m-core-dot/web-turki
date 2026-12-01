"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateApplicationStatus } from "../actions";

type ApplicationStatus = "submitted" | "under_review" | "sent_to_university" | "accepted" | "rejected";

const statuses: Array<{ value: ApplicationStatus; label: string }> = [
  { value: "submitted", label: "Dikirim" },
  { value: "under_review", label: "Sedang direview" },
  { value: "sent_to_university", label: "Diproses ke kampus" },
  { value: "accepted", label: "Diterima" },
  { value: "rejected", label: "Ditolak" },
];

export function ApplicationStatusEditor({ applicationId, currentStatus }: { applicationId: string; currentStatus: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<ApplicationStatus>((statuses.some((item) => item.value === currentStatus) ? currentStatus : "submitted") as ApplicationStatus);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save() {
    setSaving(true);
    setMessage("");
    const result = await updateApplicationStatus(applicationId, status);
    if (result.error) setMessage(result.error);
    else {
      setMessage("Timeline berhasil diperbarui.");
      router.refresh();
    }
    setSaving(false);
  }

  return <div className="mt-5 border-t border-border pt-5"><div className="rounded-lg border border-border bg-background-alt/50 p-3.5"><label className="text-xs font-semibold text-foreground" htmlFor="application-status">Perbarui status</label><p className="mt-1 text-xs leading-5 text-muted">Status ini akan terlihat oleh peserta.</p><div className="mt-3 space-y-2"><select id="application-status" value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20">{statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><Button type="button" onClick={save} disabled={saving} className="w-full gap-2"><Check className="h-4 w-4" />{saving ? "Menyimpan..." : "Simpan status"}</Button></div>{message && <p className="mt-2 text-xs text-muted">{message}</p>}</div></div>;
}
