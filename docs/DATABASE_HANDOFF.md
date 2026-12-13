# EduStaff Database Handoff

## Tujuan
Dokumen ini menjadi titik awal bagi pengembang frontend untuk memahami batas penggunaan database EduStaff.

## Proyek
- Supabase project ref: `qsidndmpktltegowdjry`
- PostgreSQL 17.x
- Zona waktu default lembaga: Asia/Jakarta
- Mata uang default: IDR

## Skema
- `public`: tabel aplikasi yang dapat digunakan melalui Data API sesuai izin dan RLS.
- `private`: fungsi dan data internal; jangan dibuka langsung ke browser.
- `compensation`: data perhitungan honor; tetap tertutup dari akses langsung klien.
- `storage`: file disimpan dalam bucket dengan aturan akses terpisah.

## Aturan frontend
1. Gunakan Supabase publishable key (atau anon key lama yang masih aktif) hanya dari konfigurasi publik.
2. Jangan pernah menaruh service-role/secret key di kode browser.
3. Gunakan `src/types/database.types.ts` untuk tipe data schema public.
4. Akses data lewat Supabase client dengan sesi pengguna; RLS tetap menjadi pemeriksaan keamanan utama.
5. Panggil fungsi bisnis melalui endpoint API resmi yang telah disediakan, bukan dengan membuka schema private.
6. Jangan menganggap tombol/halaman tersembunyi sebagai kontrol keamanan; server dan database harus memeriksa peran serta lembaga.
7. Semua permintaan yang mengubah data harus menangani error dan status sukses secara eksplisit.

## Peran
- Supervisor: pemilik/pengelola lembaga sesuai izin.
- Admin: pengelola operasional sesuai kebijakan; tidak boleh melihat rincian honor.
- Staff: hanya data dan tugas yang menjadi haknya.
- Data lintas lembaga harus selalu ditolak.

## Status QA
Schema dan pemeriksaan keamanan dasar telah dilakukan. Pengujian end-to-end login, provisioning, seluruh alur absensi/koreksi, isolasi tenant, serta Storage masih harus diselesaikan. Dokumen ini bukan pernyataan siap produksi.
