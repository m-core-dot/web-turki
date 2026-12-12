import Link from "next/link";
import { SITE_CONFIG } from "@/lib/constants";

export function PublicFooter() {
  return (
    <footer className="mtas-footer">
      <div className="wrap">
        <div className="strip">
          <span>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="9" width="16" height="11" rx="2" />
              <path d="M12 9v11M4 13h16M12 9c-2.5 0-4-1-4-2.5S9.5 4 12 9Zm0 0c2.5 0 4-1 4-2.5S14.5 4 12 9Z" />
            </svg>
            Konsultasi awal gratis
          </span>
          <span>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
              <rect x="3" y="13" width="4" height="6" rx="1.5" />
              <rect x="17" y="13" width="4" height="6" rx="1.5" />
              <path d="M19 19c0 1.5-2 2-5 2" />
            </svg>
            Pendampingan personal
          </span>
          <span>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2.5" />
              <path d="m8.5 10 1.5 1.5L13 8.5M8.5 16h7" />
            </svg>
            Proses transparan
          </span>
          <span>
            <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
            Dokumen terpantau
          </span>
        </div>

        <div className="fbar">
          <nav aria-label="Tautan footer">
            <Link href="/tentang">Tentang</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/privasi">Privasi</Link>
            <Link href="/syarat">Syarat &amp; ketentuan</Link>
            <a href={`mailto:${SITE_CONFIG.email}`}>Kontak</a>
          </nav>

          <div className="soc">
            <a
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="5" />
                <circle cx="12" cy="12" r="3.7" />
                <circle cx="17" cy="7" r=".6" />
              </svg>
            </a>
            <a
              href={SITE_CONFIG.whatsappBaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.2-.7-2.7-1.1-4.4-3.8-4.5-4-.1-.2-1.1-1.4-1.1-2.7s.7-1.9.9-2.2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.6.3.1.2.1.8-.1 1.4Z" />
              </svg>
            </a>
            <a href={`mailto:${SITE_CONFIG.email}`} aria-label="Email">
              <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
                <path d="m4 8 8 6 8-6" />
              </svg>
            </a>
          </div>
        </div>

        <p className="copy">{SITE_CONFIG.copyright}</p>
      </div>
    </footer>
  );
}
