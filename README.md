# Aplikasi KPI BPR (online)

Aplikasi penilaian KPI karyawan PT BPR Sinar Mas Pelita. Halaman statis (HTML + JavaScript) yang di-hosting di Vercel, dengan database dan login di Supabase.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html` | Aplikasi KPI |
| `online.js` | Login email + kata sandi, penghubung ke database Supabase, file bukti, unggah data awal |
| `config.js` | Alamat proyek Supabase dan kunci **anon** (aman dipublikasikan) |
| `vendor/supabase.js` | Pustaka Supabase (v2.120.1) |
| `supabase/setup.sql` | Struktur database dan aturan akses, dijalankan sekali di Supabase |
| `vercel.json` | Pengaturan hosting Vercel |

## Pemasangan pertama

1. Supabase: buat proyek, buka **SQL Editor**, jalankan `supabase/setup.sql`.
2. Supabase → **Authentication → Sign In / Providers → Email**: matikan **Confirm email** bila karyawan tidak perlu konfirmasi lewat email.
3. Isi `config.js` dengan **Project URL** dan kunci **anon public**.
4. Vercel: **Add New → Project → Import** repositori ini, lalu klik **Deploy** (tanpa pengaturan build).
5. Supabase → **Authentication → URL Configuration**: isi **Site URL** dengan alamat Vercel.
6. Buka alamat Vercel, daftar dengan email Anda, lalu unggah file cadangan `backup-kpi-….json`. Akun pertama otomatis menjadi Super Admin.

## Akun karyawan

Karyawan mendaftar sendiri dengan email, memilih namanya, lalu Super Admin/HRD menyetujui di **Organisasi → Akun login**. Sebelum disetujui, akun hanya dapat melihat daftar nama.

## Cadangan

Unduh cadangan rutin dari **Pengaturan → Data → Unduh backup**. Supabase versi gratis tidak menyimpan cadangan otomatis.

Alamat produksi: lihat dashboard Vercel proyek `aplikasi-kpi-bpr`.
