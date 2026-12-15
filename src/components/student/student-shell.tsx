"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AlertCircle, Bell, Menu, ChevronDown, KeyRound, LogOut } from "lucide-react";
import { StudentSidebar } from "./student-sidebar";
import { StudentBottomNav } from "./student-bottom-nav";
import { Avatar } from "@/components/ui/avatar";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { toast } from "@/components/ui/toast";
import { changePassword } from "@/app/ganti-password/actions";

export function StudentShell({
  children,
  participantName,
  batch,
}: {
  children: React.ReactNode;
  participantName: string;
  batch: string | number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const openPasswordModal = useCallback(() => {
    setMenuOpen(false);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
    setPasswordOpen(true);
  }, []);

  const closePasswordModal = useCallback(() => {
    if (passwordSaving) return;
    setPasswordOpen(false);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError("");
  }, [passwordSaving]);

  const submitPasswordChange = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (passwordSaving) return;
      setPasswordError("");

      if (newPassword.length < 8) {
        setPasswordError("Password baru minimal 8 karakter.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setPasswordError("Konfirmasi password tidak cocok.");
        return;
      }

      setPasswordSaving(true);
      try {
        const result = await changePassword(newPassword);
        if (!result.ok) {
          setPasswordError(result.message);
          return;
        }
        setPasswordOpen(false);
        setNewPassword("");
        setConfirmPassword("");
        toast({
          title: "Password diperbarui",
          description: "Password baru berhasil disimpan.",
          variant: "success",
        });
      } catch {
        setPasswordError("Terjadi gangguan saat menyimpan password. Silakan coba lagi.");
      } finally {
        setPasswordSaving(false);
      }
    },
    [confirmPassword, newPassword, passwordSaving]
  );

  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    setMenuOpen(false);
    try {
      await getSupabaseBrowserClient().auth.signOut();
      toast({
        title: "Berhasil keluar",
        description: "Anda telah keluar dari portal peserta.",
        variant: "success",
      });
      router.replace("/login/peserta");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }, [router, signingOut]);

  return (
    <div className="mtas-portal min-h-screen">
      <Suspense
        fallback={
          <div className="fixed inset-y-0 left-0 hidden w-64 border-r border-[var(--line)] bg-white lg:block" />
        }
      >
        <StudentSidebar isOpen={open} onClose={() => setOpen(false)} />
      </Suspense>
      <div className="lg:pl-64">
        <header className="mtas-portal-header sticky top-0 z-30 flex h-16 items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Buka menu lainnya"
              className="grid h-11 w-11 place-items-center rounded-xl text-[var(--ink)] hover:bg-[var(--primary-100)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/portal" className="flex items-center gap-2">
              <Image src="/logo.png" alt="Mumtaza Turkiye" width={28} height={28} className="rounded-lg" />
              <span className="text-sm font-bold text-[var(--ink)]">Portal peserta</span>
            </Link>
          </div>
          <div className="hidden text-sm text-[var(--muted)] lg:block">
            Portal peserta <span className="mx-2 text-[var(--line)]">/</span> Tahun Ajaran 2026
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Notifikasi"
              className="relative grid h-11 w-11 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-100)] hover:text-[var(--ink)]"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--danger)]" />
            </button>
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label={`Menu akun ${participantName}`}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[var(--primary-100)]"
              >
                <Avatar name={participantName} size="sm" />
                <span className="hidden text-left md:block">
                  <span className="block text-sm font-semibold text-[var(--ink)]">
                    {participantName.split(" ").slice(0, 2).join(" ")}
                  </span>
                  <span className="block text-xs text-[var(--muted)]">Peserta {batch}</span>
                </span>
                <ChevronDown className="hidden h-4 w-4 text-[var(--muted)] md:block" />
              </button>
              {menuOpen && (
                <div className="mtas-portal-card absolute right-0 top-full z-50 mt-2 w-56 p-2">
                  <div className="border-b border-[var(--line)] px-3 py-2">
                    <p className="truncate text-sm font-semibold text-[var(--ink)]">{participantName}</p>
                    <p className="text-xs text-[var(--muted)]">Peserta {batch}</p>
                  </div>
                  <button
                    type="button"
                    onClick={openPasswordModal}
                    className="mt-1 flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[var(--ink)] hover:bg-[var(--primary-50)]"
                  >
                    <KeyRound className="h-4 w-4 text-[var(--primary)]" />
                    Ganti password
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="flex min-h-[42px] w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--danger)] hover:bg-[var(--danger-50)] disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    {signingOut ? "Keluar..." : "Keluar"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="px-4 pt-5 pb-24 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
      <StudentBottomNav />
      <Dialog
        open={passwordOpen}
        onClose={closePasswordModal}
        title="Ganti password"
        description="Buat password baru minimal 8 karakter untuk akunmu."
        size="sm"
      >
        <form onSubmit={submitPasswordChange} className="space-y-4">
          <Input
            label="Password baru"
            type="password"
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
          />
          <Input
            label="Konfirmasi password"
            type="password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Ketik ulang password baru"
            autoComplete="new-password"
          />
          {passwordError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-[var(--danger-50)] px-3 py-2.5 text-sm font-medium text-[var(--danger)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{passwordError}</span>
            </div>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={closePasswordModal} disabled={passwordSaving}>
              Batal
            </Button>
            <Button type="submit" isLoading={passwordSaving}>
              Simpan password
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
