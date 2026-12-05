# FindIT - Lost and Found FT Unmul

Aplikasi lost-and-found untuk Fakultas Teknik Universitas Mulawarman. Frontend React/Vite menggunakan Supabase Auth, PostgreSQL, dan private Storage untuk data laporan serta foto bukti.

## Menjalankan lokal

```bash
npm ci
```

Salin `.env.example` menjadi `.env.local`, lalu isi:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Jalankan aplikasi:

```bash
npm run dev
```

## Database dan akun

Terapkan migrasi di `supabase/migrations/` pada project Supabase menggunakan Supabase CLI. Migrasi tidak membuat akun demo atau password default.

Buat Admin pertama melalui Supabase Auth Dashboard dengan email yang sesuai format username aplikasi. Jika belum ada Admin aktif, sesuaikan email pada `supabase/bootstrap_first_admin.sql`, lalu jalankan file itu sekali melalui Supabase SQL Editor sebagai project owner. Langkah manual ini hanya diperlukan untuk Admin pertama.

Setelah Admin pertama berhasil login, akun Pelapor dan Admin dapat ditambahkan dari menu **Manajemen Akun Pengguna**; akun Satpam ditambahkan dari **Manajemen Satpam**. Form akan meminta nama, username, nomor WhatsApp, dan password awal. Sampaikan username dan password awal kepada pemilik akun melalui kanal yang aman.

Username login dipetakan ke email internal dengan domain `findit.local`. Peran baru ditetapkan melalui RPC yang hanya dapat dipanggil Admin aktif; password disimpan dalam bentuk hash.
Jangan pernah memasukkan `service_role` key ke variabel `VITE_*` atau kode frontend.

## Alur utama

1. Pelapor membuat laporan kehilangan atau penemuan dan dapat mengajukan klaim.
2. Satpam memverifikasi klaim dan melakukan verifikasi identitas fisik sebelum serah terima.
3. Admin mengelola akun Satpam, laporan, kategori/lokasi, pengaturan, dan audit.

Foto bukti disimpan di bucket privat `findit-evidence`. Foto dibatasi maksimal 3 MB dengan format JPG, PNG, atau WEBP.

## Stack

- Vite 8, React 19, TypeScript
- Supabase Auth, PostgreSQL, dan Storage
- Tailwind CSS, Framer Motion, GSAP, Lenis
- Vitest dan Testing Library

## Build dan test

```bash
npm run build
npm run lint
npm run test:run
```

Untuk hosting SPA, set variabel Supabase pada environment hosting dan pastikan URL situs/redirect Auth Supabase sesuai domain deployment.
