---
trigger: always_on
description: Standar UI/UX, Design System, dan aturan konsistensi visual anti-AI-slop untuk seluruh pengembangan frontend.
---

# UI Craft & Consistency Rules

## 1. Prinsip Utama (Safety First)
- DILARANG merusak, menghapus, atau mengubah business logic, API calls, routing, dan state management yang sudah berjalan saat melakukan perbaikan UI.
- Setiap perubahan UI harus memprioritaskan konsistensi antar halaman, keterbacaan (readability), dan kenyamanan penggunaan (usability) dibanding dekorasi berlebihan.

## 2. Sistem Warna & Permukaan (Neutral-First)
- Gunakan skala warna netral yang konsisten (Zinc atau Slate) untuk background, surface/card, border, dan teks.
- DILARANG menggunakan warna hex acak (hardcoded) di dalam komponen. Gunakan CSS variables / Tailwind theme tokens.
- Gunakan maksimal **1 warna aksen utama** (primary accent) khusus untuk CTA utama, active state, dan fokus.
- Gunakan warna semantik hanya untuk status: Emerald (success), Amber (warning), Rose/Red (error/destructive).
- Hierarchy permukaan:
  - Light mode: Background `bg-zinc-50`, Card `bg-white` dengan border `border-zinc-200/80`.
  - Dark mode: Background `bg-zinc-950`, Card `bg-zinc-900/70` dengan border `border-white/10`.

## 3. Tipografi & Hierarki Informasi
- Gunakan maksimal 1 font utama (`Plus Jakarta Sans` atau `Inter`) untuk UI, dan monospace (`JetBrains Mono`) hanya untuk angka/kode/tabel data.
- Heading utama: `font-semibold tracking-tight` (jangan terlalu banyak memakai `font-extrabold`).
- Body text: gunakan kontras sekunder (`text-zinc-600` di light mode atau `text-zinc-400` di dark mode), bukan hitam/putih penuh.
- Jaga panjang baris paragraf agar nyaman dibaca (`max-w-prose` atau `max-w-2xl`).

## 4. Spacing, Layout & Border Radius Lock
- Semua jarak (padding, margin, gap) WAJIB mengikuti kelipatan 4px/8px (`p-4`, `p-6`, `gap-4`, `gap-6`, `space-y-6`).
- Kunci radius sudut secara global:
  - Card & Modal: `rounded-xl`
  - Button, Input, Select: `rounded-lg`
  - Badge, Pill, Avatar: `rounded-full`
- Layout shell (Navbar/Sidebar/Container) wajib memiliki lebar maksimal konsisten (`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`) agar konten tidak bergeser saat berpindah halaman.

## 5. Disiplin Komponen (Single Source of Truth)
- Sebelum membuat elemen UI baru, CEK folder `components/ui/` terlebih dahulu. WAJIB reuse komponen yang sudah ada (`Button`, `Card`, `Input`, `Badge`, `Modal`, `Table`).
- DILARANG membuat styling tombol atau input baru secara manual berulang-ulang di dalam file halaman.
- Gunakan hanya `lucide-react` untuk seluruh ikon dengan ukuran konsisten (`w-4 h-4` di dalam tombol/badge, `w-5 h-5` untuk navigasi).

## 6. Standar UX & Interaksi Wajib (4 States)
Setiap halaman atau fitur interaktif WAJIB memiliki:
1. **Interactive states**: `hover`, `active`, `disabled`, dan `focus-visible:ring-2` dengan transisi halus (`transition-colors duration-150`).
2. **Loading state**: Skeleton loader yang sesuai bentuk konten (hindari teks "Loading..." polos).
3. **Empty state**: Ilustrasi ikon sederhana + penjelasan singkat + tombol aksi jika data kosong.
4. **Error & Feedback state**: Pesan error yang jelas di dekat input (inline validation) dan notifikasi toast yang rapi.

## 7. Daftar Larangan Keras (Anti-AI-Slop Blacklist & Neo-Brutalist Identity)
- DILARANG menggunakan gradasi neon/ungu-biru generik sebagai background utama.
- Pertahankan identitas **Clean Neo-Brutalism** (border tegas `2px` via token `border-neo` + hard offset shadow `shadow-neo-1..4` via `--neo-shadow`, hindari blur shadow `shadow-2xl` yang keruh).
- DILARANG memakai emoji sebagai pengganti ikon UI profesional.
- DILARANG membuat tampilan terlalu padat; beri ruang napas (whitespace) yang lega antar section.
- DILARANG mengabaikan tampilan mobile; setiap grid/tabel wajib responsif (tidak boleh horizontal overflow di layar kecil).
