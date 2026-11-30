"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getExistingApplication } from "./actions";

export function IntakeStatusCard({ status, intakeId }: { status: string; intakeId: string }) {
  const isOpen = status === "open";
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { let active = true; void getExistingApplication(intakeId).then((result) => { if (active && result.data) setSubmitted(true); }); const update = () => setSubmitted(true); window.addEventListener("mtas-application-submitted", update); return () => { active = false; window.removeEventListener("mtas-application-submitted", update); }; }, [intakeId]);
  return <div className="rounded-xl border border-border bg-surface p-5 shadow-card"><p className="text-sm text-muted">Status intake</p><Badge variant={isOpen ? "success" : "info"} dot className="mt-2">{isOpen ? "Sedang dibuka" : status === "closed" ? "Ditutup" : "Akan diumumkan"}</Badge><p className="mt-5 text-sm leading-6 text-muted">{submitted ? "Aplikasi sudah dikirim dan sedang menunggu pemeriksaan admin." : isOpen ? "Kamu dapat mengajukan aplikasi selama periode ini masih dibuka." : "Informasi pendaftaran akan diperbarui oleh admin."}</p>{isOpen && <Button className="mt-5 w-full" disabled={submitted} onClick={() => document.getElementById("submit-application")?.click()}>{submitted ? "Aplikasi Terkirim" : "Kirim Aplikasi"} {!submitted && <ArrowRight className="h-4 w-4" />}</Button>}</div>;
}
