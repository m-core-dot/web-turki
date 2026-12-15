"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { label: "Beranda", href: "/" },
  { label: "Universitas", href: "/universitas" },
  { label: "Alur Pendaftaran", href: "/alur-pendaftaran" },
  { label: "FAQ", href: "/faq" },
  { label: "Tentang", href: "/tentang" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="mtas-header">
      <div className="wrap nav">
        <Link
          className="logo"
          href="/"
          aria-label="Mumtaza Turkiye beranda"
          onClick={() => setOpen(false)}
        >
          <Image
            src="/logo.png"
            alt=""
            width={36}
            height={36}
            priority
          />
          <span>Mumtaza Turkiye</span>
        </Link>

        <nav className="links" aria-label="Menu utama">
          {links.map((link) => {
            const isCurrent =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isCurrent ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="nav-r">
          <Link className="masuk" href="/login/peserta">
            Masuk
          </Link>
          <Link className="btn sm" href="/registrasi">
            Buat akun
          </Link>
          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              {open ? (
                <path d="M18 6 6 18M6 6l12 12" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="mtas-mobile-nav">
          <nav aria-label="Menu seluler">
            {links.map((link) => {
              const isCurrent =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="mobile-actions">
              <Link
                href="/login/peserta"
                className="btn outline sm"
                onClick={() => setOpen(false)}
              >
                Masuk
              </Link>
              <Link
                href="/registrasi"
                className="btn sm"
                onClick={() => setOpen(false)}
              >
                Buat akun
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
