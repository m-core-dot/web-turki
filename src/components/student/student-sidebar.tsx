"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { toast } from "@/components/ui/toast";
import {
  LayoutDashboard, User, BookOpen, FileText, GraduationCap, Send,
  Wallet, X, LogOut, type LucideIcon,
} from "lucide-react";

const allItems = [
  ["Dashboard", "/portal", LayoutDashboard],
  ["Biodata", "/portal/biodata", User],
  ["Pendidikan", "/portal/pendidikan", BookOpen],
  ["Dokumen", "/portal/dokumen", FileText],
  ["Universitas", "/portal/universitas", GraduationCap],
  ["Aplikasi", "/portal/aplikasi", Send],
  ["Pembayaran", "/portal/pembayaran", Wallet],
] as const satisfies ReadonlyArray<readonly [string, string, LucideIcon]>;

export function StudentSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await getSupabaseBrowserClient().auth.signOut();
      toast({
        title: "Berhasil keluar",
        description: "Anda telah keluar dari portal peserta.",
        variant: "success",
      });
      onClose();
      router.replace("/login/peserta");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const renderItem = ([label, href, Icon]: readonly [string, string, LucideIcon]) => {
    const active = href === "/portal" ? pathname === href : pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
          active
            ? "bg-[var(--primary-50)] font-semibold text-[var(--primary-hover)]"
            : "font-medium text-[var(--muted)] hover:bg-[var(--primary-50)]/60 hover:text-[var(--ink)]"
        )}
      >
        <Icon className={cn("h-[18px] w-[18px]", active && "text-[var(--primary)]")} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <>
      <div
        className={cn("fixed inset-0 z-40 bg-[#12292A]/35 backdrop-blur-xs lg:hidden", !isOpen && "hidden")}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "mtas-portal-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-transform lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--line)] px-5">
          <Link href="/portal" className="flex items-center gap-2.5" onClick={onClose}>
            <Image src="/logo.png" alt="Mumtaza Turkiye" width={34} height={34} className="rounded-lg" />
            <div>
              <span className="block text-sm font-bold leading-tight text-[var(--ink)]">Mumtaza Turkiye</span>
              <span className="block text-xs text-[var(--muted)]">Portal peserta</span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="grid h-10 w-10 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-50)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Menu portal peserta" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {allItems.map(renderItem)}
        </nav>

        <div className="border-t border-[var(--line)] p-3">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-50)] disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{signingOut ? "Keluar..." : "Keluar portal"}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
