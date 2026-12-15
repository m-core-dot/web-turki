"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, GraduationCap, LayoutDashboard, Send, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const primaryItems = [
  { label: "Beranda", href: "/portal", Icon: LayoutDashboard },
  { label: "Biodata", href: "/portal/biodata", Icon: User },
  { label: "Dokumen", href: "/portal/dokumen", Icon: FileText },
  { label: "Kampus", href: "/portal/universitas", Icon: GraduationCap },
  { label: "Aplikasi", href: "/portal/aplikasi", Icon: Send },
] as const satisfies ReadonlyArray<{ label: string; href: string; Icon: LucideIcon }>;

export function StudentBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama peserta"
      className="mtas-portal-bottom-nav fixed inset-x-0 bottom-0 z-30 lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1 py-1.5">
        {primaryItems.map(({ label, href, Icon }) => {
          const active = href === "/portal" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] transition-colors",
                active
                  ? "bg-[var(--primary-50)] font-semibold text-[var(--primary)]"
                  : "font-medium text-[var(--muted)] hover:text-[var(--ink)]"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
