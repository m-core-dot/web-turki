# MTAS Project Instructions

- Untuk semua halaman UI publik dan fitur UI baru, ikuti panduan desain resmi di `../rules/DESIGN-GUIDE.md` (dan referensi visual `../rules/landing-mtas-v2.html`).
- Gunakan token CSS di `src/app/globals.css` (`:root`) dan font `Outfit` (`--font`). Jangan menambahkan nilai hex baru, hitam murni (`#000`), atau abu-abu netral murni di komponen.
- Jangan memakai `<select>` bawaan browser; gunakan komponen `<Dropdown>` (`src/components/ui/dropdown.tsx`).
- Simpan konfigurasi kontak/rute bersama (WhatsApp, email, media sosial) di `SITE_CONFIG` (`src/lib/constants.ts`), bukan hardcode per halaman.
- Patuhi aturan kontras WCAG AA, aksesibilitas keyboard, target sentuh minimal 44px di mobile, dan `prefers-reduced-motion`.
