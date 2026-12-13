# EduStaff Database Master v1.0.0 — Fresh Install Guide

## Tujuan
Paket ini membangun skema database EduStaff pada proyek Supabase BARU dan KOSONG. Jangan jalankan seluruh file ini pada database aktif yang sudah berisi data.

## Persyaratan gratis
- Akun Supabase dan satu proyek baru yang kosong.
- Akun GitHub dan repository untuk menyimpan sumber kode.
- Akses Supabase SQL Editor.
- Tidak membutuhkan Development Branch berbayar.

## Urutan migrasi kanonis
Jalankan satu per satu, berurutan, dari folder `supabase/migrations/`:

1. `20261213000100_foundation.sql`
2. `20261213000200_organization.sql`
3. `20261213000300_schedules_tasks.sql`
4. `20261213000400_attendance.sql`
5. `20261213000500_validation_workflow.sql`
6. `20261213000600_compensation.sql`
7. `20261213000700_system_operations.sql`
8. `20261213000800_security_rls.sql`
9. `20261213000900_functions_storage.sql`
10. `20261213001000_final_rls_and_storage_policies.sql`
11. `20261213001100_secure_api_and_invitation_workflows.sql`
12. `20261213001200_least_privilege_function_grants.sql`
13. `20261213001300_final_acl_and_assignment_scope.sql`

Gunakan SQL Editor dan tunggu setiap perintah selesai tanpa error sebelum melanjutkan ke file berikutnya. Jika ada error, hentikan proses, simpan pesan error, dan jangan lanjutkan secara acak.

## Pengujian setelah instalasi
Jalankan file di `supabase/tests/` setelah seluruh migrasi selesai:

- `01_schema_smoke.sql`
- `02_security_catalog.sql`
- `06_fresh_install_catalog.sql`
- `07_function_and_policy_catalog.sql`

File berikut adalah prosedur pengujian manual, bukan tes otomatis penuh:
- `03_rls_role_matrix.sql` — butuh akun Admin, Supervisor, Staff dan JWT masing-masing.
- `04_attendance_race.sql` — butuh dua sesi autentikasi dan QR valid yang sama.
- `05_compensation_vectors.sql` — butuh data aktivitas dan aturan honor uji.

Jangan menandai pengujian manual sebagai lulus sebelum bukti hasil tersedia.

## Catatan konfigurasi Supabase
- `citext`, `pgcrypto`, dan `uuid-ossp` diletakkan pada schema `extensions`.
- Supabase menyediakan schema bawaan `auth` dan `storage`; migrasi membuat bucket dan policy pada `storage`.
- Aktifkan leaked password protection pada Authentication settings sebelum produksi.
- Jangan menaruh `service_role`, secret key, password, JWT secret atau token di repository atau frontend.
- `private` dan `compensation` sengaja tidak diekspos ke Data API.
- Fungsi `public.api_*` adalah pintu RPC yang boleh dipanggil client terautentikasi. Fungsi internal `private.*` tidak boleh dipanggil langsung oleh client.
- Penerimaan undangan hanya untuk service role melalui Edge Function terpercaya. Jangan panggil dari browser.
- Storage: `institution-logos` publik (maksimum 2 MB), `profile-photos` privat (5 MB), `task-evidence` privat (10 MB).

## Data awal
Migrasi tidak membuat akun Supervisor/Admin/Staff dan tidak memasukkan data lembaga demo. Buat akun Supervisor pertama melalui proses bootstrap terpisah yang telah ditinjau. Jangan memasukkan UUID Auth palsu ke profiles.

## Batas status
**Status pengujian berdasarkan laporan pengguna:** instalasi bersih dan pengujian fungsional manual telah dinyatakan BERHASIL. Untuk catatan audit, simpan atau tautkan bukti berikut pada folder QA:
- nama file yang dijalankan,
- hasil sukses/error,
- hasil ketiga SQL test,
- screenshot/hasil pengaturan Auth,
- hasil tes akses per role dan Storage.

Baru setelah bukti tersebut ditinjau, paket dapat dinyatakan lolos uji instalasi.
