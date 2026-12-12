---
applyTo: "src/**/*.{tsx,ts,css}"
---

# Aturan UI & Desain Halaman/Fitur MTAS

Setiap pembuatan atau perubahan halaman UI dan fitur baru di `src/` **wajib** mengikuti `../rules/DESIGN-GUIDE.md`.

## Ringkasan Aturan Wajib

1. **Palet & Token Warna**
   - Gunakan token CSS dari `src/app/globals.css` (`--primary`, `--primary-hover`, `--primary-50`..`500`, `--accent`, `--mahogany`, `--danger`, `--danger-hover`, `--success`, `--ink`, `--muted`, `--subtle`, `--line`, `--bg`, `--footer`).
   - **Dilarang**: menulis warna hex baru di komponen, memakai biru bawaan, `#000`, atau abu-abu netral murni.
   - **Dilarang**: teks putih di atas `--niagara` / `--primary-500` (`#05A49C`) atau merah logo `#F30E0E` untuk teks/tombol (gunakan `--primary` `#037A74` dan `--danger` `#C90B0B`).
   - Warna tidak boleh menjadi satu-satunya penanda status; selalu sertakan teks atau ikon.

2. **Tipografi & Copywriting**
   - Font utama: `Outfit` (`400, 500, 600, 700`) via `--font`.
   - Maksimal satu `<h1>` per halaman, hierarki heading berurutan, *sentence case*, penekanan kata kunci memakai `<em>` berwarna `--mahogany`.
   - Bahasa Indonesia ramah dengan kata ganti **"kamu"**. Label baku: **Daftar** / **Buat akun** (header), **Masuk**, **Chat WhatsApp**, **Cari**, **Lihat detail**.

3. **Layout, Radius, & Elevasi**
   - Kontainer utama memakai `.wrap` (`max-width: 1120px`, padding `0 24px`), antar seksi `44px` (`section`), header seksi memakai `.head` (`H2` + `.sub`).
   - Cek responsif di lebar **390px**, **768px**, dan **1280px**.
   - Elemen di dalam kartu memiliki radius lebih kecil daripada kartunya (misal kartu `18px`, gambar di dalamnya `14px`).

4. **Komponen Standar**
   - **Dropdown**: **Jangan pernah** memakai `<select>` bawaan browser. Gunakan `<Dropdown>` dari `src/components/ui/dropdown.tsx` (mendukung keyboard penuh & varian `boxed` untuk form biasa).
   - **Tombol**: Gunakan `.btn` (`.sm`, `.ghost`, `.outline`, `.danger`, `[disabled]`). Satu tombol primer per area.
   - **Form**: Gunakan `.mtas-input` / `.field`, label di atas, tanda wajib dengan teks `(wajib)`, pesan error spesifik di `.field-msg`.
   - **Badge**: Gunakan `.mtas-badge` (`.info`, `.success`, `.warn`, `.danger`) dengan teks jelas.
   - **Gambar/Placeholder**: Gunakan `.ph` dengan `--img` CSS variable dan `data-label` saat belum ada foto; gambar informatif wajib memiliki `alt` / `role="img"` + `aria-label`.
   - **Shell Publik**: Gunakan `PublicShell` (`PublicHeader`, `PublicFooter`, dan tombol WhatsApp mengambang `.mtas-wa`) dengan konfigurasi dari `SITE_CONFIG` (`src/lib/constants.ts`).

5. **Aksesibilitas & Gerak**
   - Pertahankan `:focus-visible` ring dan `@media (prefers-reduced-motion: reduce)`.
   - Target sentuh minimal `44×44px` di mobile, semua kontrol dapat dioperasikan dengan keyboard, dan navigasi mobile dapat dibuka tanpa hover.
   - Hanya animasikan `background-color`, `color`, `border-color`, `box-shadow`, `transform`, `opacity` (`150ms` warna, `200ms` transformasi). Tidak ada animasi otomatis berulang.
