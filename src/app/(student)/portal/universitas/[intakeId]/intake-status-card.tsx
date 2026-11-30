"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function IntakeStatusCard({ status }: { status: string }) {
  const isOpen = status === "open";
  return <div className="rounded-xl border border-border bg-surface p-5 shadow-card"><p className="text-sm text-muted">Status intake</p><Badge variant={isOpen ? "success" : "info"} dot className="mt-2">{isOpen ? "Sedang dibuka" : status === "closed" ? "Ditutup" : "Akan diumumkan"}</Badge><p className="mt-5 text-sm leading-6 text-muted">{isOpen ? "Kamu dapat mengajukan aplikasi selama periode ini masih dibuka." : "Informasi pendaftaran akan diperbarui oleh admin."}</p>{isOpen && <Button className="mt-5 w-full" onClick={() => document.getElementById("submit-application")?.click()}>Kirim Aplikasi <ArrowRight className="h-4 w-4" /></Button>}</div>;
}
