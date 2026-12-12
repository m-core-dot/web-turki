<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Aturan Desain UI MTAS

Semua halaman dan fitur UI baru di project ini **wajib** mengikuti panduan desain di `../rules/DESIGN-GUIDE.md` (dengan referensi visual `../rules/landing-mtas-v2.html` dan detail aturan di `.github/instructions/ui-design.instructions.md`).

- Gunakan token CSS dari `src/app/globals.css` (`:root`) dan font `Outfit` (`--font`).
- Jangan memakai `<select>` bawaan browser; gunakan `<Dropdown>` (`src/components/ui/dropdown.tsx`).
- Simpan rute/kontak bersama (WhatsApp, email, media sosial) di `SITE_CONFIG` (`src/lib/constants.ts`).
- Pastikan semua halaman baru memenuhi checklist aksesibilitas & responsif (`390px`, `768px`, `1280px`) pada `../rules/DESIGN-GUIDE.md`.

