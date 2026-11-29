"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { sendTestWhatsAppAction } from "./actions";

export function TestWhatsAppButton() {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setMessage("");
    const result = await sendTestWhatsAppAction(phone);
    setLoading(false);
    if (!result.ok) {
      setMessage(result.message);
      return;
    }
    setMessage("Pesan test berhasil dikirim.");
    setPhone("");
  }

  return <>
    <Button onClick={() => setOpen(true)}><Send className="h-4 w-4" />Test Pesan WA</Button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Test pesan WhatsApp" description="Kirim pesan test ke nomor WhatsApp yang Anda masukkan.">
      <div className="space-y-4">
        <label className="block text-sm font-medium text-foreground">Nomor WhatsApp
          <input className="mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="08123456789" inputMode="tel" />
        </label>
        {message && <p className="text-sm text-muted">{message}</p>}
        <Button className="w-full" onClick={() => void submit()} disabled={loading || !phone.trim()} isLoading={loading}>Kirim Test</Button>
      </div>
    </Dialog>
  </>;
}
