# Audit 13 Migration, Database, dan Supabase Auth

Tanggal audit: 14 Desember 2026
Project target: `lysssrlybypwlbaxgtqt`
Status: audit read-only; tidak ada perubahan database, Auth, atau Edge Function.

## 1. Rangkaian migration

Manifest kanonis: `edustaff-database-master-v1.0.0/MIGRATION_MANIFEST.md`.

13 file yang diperiksa:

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

Tanggung jawab berurutan: fondasi & identitas; struktur organisasi; jadwal & tugas; absensi; koreksi & approval; kompensasi; operasi sistem; RLS awal; fungsi workflow & Storage; finalisasi RLS/Storage; API aman & invitation; least-privilege function grants; ACL final & tenant scope.

### Temuan

- Migration ledger project aktif kosong, sementara schema sudah berisi 21 tabel public, 1 private, dan 4 compensation.
- Manifest menegaskan 13 file tersebut adalah canonical fresh-install chain yang mengonsolidasikan final state; bukan SQL historis byte-for-byte dari 15 migration ledger lama.
- Manifest juga menyatakan chain belum pernah diuji end-to-end pada database kosong.
- Karena project aktif sudah memiliki objek database, jangan replay 13 migration dan jangan mengubah migration history untuk sekadar menghilangkan ledger kosong.
- Project ref pada handoff lama berbeda dari project frontend aktif. Project aktif yang diaudit di sini adalah `lysssrlybypwlbaxgtqt`.

## 2. Hasil pemeriksaan live database

- 21/21 tabel public yang diperiksa memiliki RLS aktif.
- Tabel `private.username_identities` memiliki RLS aktif.
- Keempat tabel schema `compensation` memiliki RLS aktif.
- Tidak ada tabel yang memakai FORCE ROW LEVEL SECURITY.
- Banyak tabel public masih memiliki privilege tabel `SELECT` dan `INSERT` bagi role `anon`. RLS tetap membatasi row karena policy aplikasi ditujukan ke `authenticated`, tetapi grant anon yang tidak diperlukan harus dikaji dan dikurangi melalui hardening migration terpisah setelah seluruh akses API dan Storage diverifikasi.
- Schema private dan compensation tidak boleh diekspos ke browser.
- Tabel `invitations` mewajibkan `invited_by` FK ke profiles; ini membuat invitation biasa tidak cocok untuk membuat Admin pertama ketika belum ada profile.
- Profile pertama harus `role='admin'`, `is_owner=false`, `estimate_visible=false`, status awal `invited`.

## 3. RPC dan Security Advisor

- Lima public RPC `api_issue_qr`, `api_claim_attendance`, `api_request_attendance_correction`, `api_decide_correction`, dan `api_calculate_estimate` adalah SECURITY DEFINER dan hanya diberikan ke authenticated, bukan anon.
- Advisor security memberi warning untuk kelima RPC karena authenticated dapat menjalankan SECURITY DEFINER. Ini sesuai desain browser API wrapper, bukan otomatis kerentanan. Jangan mencabut EXECUTE sebelum pengganti API dan validasi role diuji.
- Fungsi internal invitation acceptance hanya untuk service_role.
- Review tambahan wajib mencakup body, search_path, grant, tenant check, role check, dan uji JWT nyata.

## 4. Edge Function yang terpasang

- `username-login` aktif (versi 2).
- `account-provisioning` tidak ditemukan pada daftar Edge Function aktif.
- Source `username-login` menggunakan wildcard CORS `*`; ubah ke origin aplikasi yang tepat sebelum produksi.
- Login melakukan lookup username melalui service role, mengambil email dari Auth, lalu `signInWithPassword`. Status profile harus active. Password tidak disimpan di tabel profiles.
- Source belum menunjukkan rate limiting aplikasi khusus; tambahkan proteksi brute-force/rate-limit di perimeter atau layanan backend dan pantau Auth rate limits.

## 5. Audit konfigurasi Supabase Auth

Konektor project yang tersedia tidak menyediakan pembacaan konfigurasi Auth Management API. Karena itu, nilai aktual Site URL, Additional Redirect URLs, email provider/SMTP, template Invite User, confirm-email behavior, password policy, leaked-password protection, dan rate limits **belum dapat diverifikasi** dari sesi ini.

Dokumentasi Supabase yang diperiksa menyatakan bahwa `inviteUserByEmail` dapat menerima `redirectTo`, tetapi redirect hanya diterima jika URL terdaftar pada allow list. Template Invite User memakai `{{ .ConfirmationURL }}`; Site URL dan redirect URL harus disesuaikan dengan halaman callback aplikasi.

Sebelum mengirim undangan sungguhan, periksa di Supabase Dashboard:
- Authentication → URL Configuration: Site URL dan Additional Redirect URLs untuk callback GitHub Pages yang benar.
- Authentication → Email Templates → Invite user: link memakai `{{ .ConfirmationURL }}` dan teks instruksi jelas.
- Authentication → SMTP Settings: provider email aktif, sender domain benar, dan pengiriman uji berhasil.
- Authentication → Sign In / Providers: Email provider aktif dan pengaturan konfirmasi email sesuai alur undangan.
- Authentication → Security and Protection / Rate Limits: password minimum, proteksi password bocor bila tersedia pada plan, dan rate limit email/login.
- Authentication → Logs: verifikasi email invite dan callback tidak gagal.

URL GitHub Pages jangan ditebak atau dimasukkan ke kode sebelum URL deployment final dikonfirmasi. Gunakan env `APP_BASE_URL` untuk redirect URL di Edge Function.

## 6. Rancangan bootstrap backend yang diperbarui

Jangan gunakan tabel `invitations` untuk Admin pertama. Rancangan yang disiapkan:

1. Edge Function `bootstrap-admin` menerima request satu kali dengan secret `EDUSTAFF_BOOTSTRAP_KEY`, validasi payload, origin, metode, dan ukuran body.
2. Fungsi mengirim undangan Auth melalui `auth.admin.inviteUserByEmail` dengan `redirectTo = APP_BASE_URL + '/auth/callback'`.
3. Fungsi memanggil RPC database `public.bootstrap_admin_data` (draft SQL terpisah). RPC memverifikasi service_role, Auth user/email, keadaan database kosong, lalu dalam satu transaksi membuat institusi, settings default, profile Admin `invited`, username mapping privat, dan audit log.
4. Jika RPC gagal, Edge Function menghapus Auth user yang baru dibuat sebagai kompensasi. Jika penghapusan gagal, catat error operasional tanpa menulis token/secret.
5. Setelah email diverifikasi dan pengguna menetapkan password melalui halaman callback, Edge Function `activate-bootstrap-admin` memverifikasi JWT dan `email_confirmed_at`, lalu hanya mengubah profile Admin yang cocok dari invited ke active.
6. Setelah bootstrap sukses, rotasi/hapus secret bootstrap. Endpoint tetap terkunci oleh singleton institution dan pemeriksaan database.

RPC SQL masih berupa draft dan belum diterapkan. Source Edge Function yang disiapkan belum dideploy. Tidak ada secret atau kredensial dalam repository.

## 7. Gerbang sebelum deploy

- [ ] Pemilik proyek memeriksa dan mengonfirmasi URL callback, SMTP, template Invite User, dan Auth rate limits.
- [ ] RPC SQL draft direview dan dibuat sebagai migration baru memakai Supabase CLI di lingkungan kerja (jangan menulis migration history manual).
- [ ] Hardening privilege anon pada tabel public direncanakan sebagai migration terpisah dan diuji dengan matriks role lengkap.
- [ ] CORS username-login diperketat.
- [ ] Edge Function source direview, deploy ke project yang benar, dan diuji dengan email dummy.
- [ ] Uji gagal parsial, request paralel, secret salah, Auth user sudah ada, redirect tidak diizinkan, email belum verified, akun suspended/disabled, dan endpoint bootstrap dipanggil ulang.
- [ ] Verifikasi Admin tidak dapat membaca schema compensation atau nominal honor.
- [ ] Setelah sukses, rotasi/hapus `EDUSTAFF_BOOTSTRAP_KEY`.

