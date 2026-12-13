"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { verifyPayment } from "../actions";

export function VerifyPaymentButton({ transactionId, disabled }: { transactionId: string; disabled: boolean }) {
  const [loading, setLoading] = useState(false);
  const handleVerify = async () => {
    setLoading(true);
    const result = await verifyPayment(transactionId);
    setLoading(false);
    if (!result.ok) {
      toast({ title: "Verifikasi gagal", description: result.message, variant: "warning" });
      return;
    }
    toast({ title: "Pembayaran terverifikasi", description: `Invoice ${result.invoiceNumber} dibuat${result.notificationSent ? " dan link dikirim ke WhatsApp peserta" : ". WhatsApp belum terkirim"}.`, variant: "success" });
    window.location.reload();
  };
  return <Button type="button" onClick={() => void handleVerify()} disabled={disabled || loading} isLoading={loading}><Check className="h-4 w-4" />{disabled ? "Sudah Terverifikasi" : "Verifikasi"}</Button>;
}
