# Integrasi Admin Pertama — Akun Auth yang Sudah Ada

> Status: DRAFT / BELUM DISETUJUI. Dokumen ini khusus untuk menghubungkan akun Auth yang sudah ada. Jangan jalankan sebelum SQL dan Edge Function direview serta disetujui.

## Kondisi akun yang ditangani

- Auth UUID: `UUID_AUTH_USER`
- Email: `EMAIL_AUTH_USER`
- Email Auth: sudah terkonfirmasi.
- Password: sudah dibuat oleh pemilik akun.
- Profil, lembaga, dan pemetaan username: belum tersedia saat pemeriksaan terakhir.

Tidak ada undangan email baru, pembuatan akun Auth, atau penggantian password dalam prosedur ini.

## Data Admin dan lembaga

- Lembaga: `NAMA_LEMBAGA`
- Slug lembaga yang disiapkan: `slug-lembaga`
- Nama Admin: `NAMA_ADMIN`
- Username: `USERNAME_ADMIN`
- Email: `EMAIL_AUTH_USER`
- Auth UUID: `UUID_AUTH_USER`

Pastikan kembali ejaan nama lembaga dan slug sebelum menjalankan prosedur.

## Prasyarat wajib

- [ ] Draft SQL `bootstrap_existing_admin_data` sudah direview, diuji di project disposable, dibuat menjadi migration, dan diterapkan dengan persetujuan.
- [ ] Edge Function `bootstrap-existing-admin` sudah direview dan dideploy.
- [ ] Function disetel `verify_jwt=false` karena autentikasi operator memakai header `x-bootstrap-key`; function wajib memvalidasi key tersebut sendiri.
- [ ] Secret `EDUSTAFF_BOOTSTRAP_KEY` minimal 32 karakter acak tersedia hanya di Edge Function Secrets dan terminal operator tepercaya.
- [ ] `APP_BASE_URL`, `SUPABASE_URL`, dan `SUPABASE_SERVICE_ROLE_KEY` tersedia di lingkungan Edge Function. Jangan menampilkan nilainya.
- [ ] Pemeriksaan database terakhir masih menunjukkan satu Auth user yang cocok, serta belum ada institutions, profiles, atau username identities.
- [ ] Email Auth tetap terkonfirmasi dan password sudah disetel.
- [ ] Tidak ada proses bootstrap lain yang berjalan.

## Prosedur operator

Jalankan dari terminal tepercaya setelah seluruh prasyarat dan persetujuan terpenuhi. Jangan jalankan dari browser/frontend. Masukkan key secara interaktif agar tidak tertulis pada command history:

```bash
read -rsp "Bootstrap key: " EDUSTAFF_BOOTSTRAP_KEY
echo
curl --fail-with-body --silent --show-error \
  -X POST \
  "https://lysssrlybypwlbaxgtqt.supabase.co/functions/v1/bootstrap-existing-admin" \
  -H "Content-Type: application/json" \
  -H "x-bootstrap-key: ${EDUSTAFF_BOOTSTRAP_KEY}" \
  --data '{
    "institution_name": "NAMA_LEMBAGA",
    "institution_slug": "slug-lembaga",
    "auth_user_id": "UUID_AUTH_USER",
    "full_name": "NAMA_ADMIN",
    "email": "EMAIL_AUTH_USER",
    "username": "USERNAME_ADMIN"
  }'
unset EDUSTAFF_BOOTSTRAP_KEY
```

Jangan memasukkan password ke payload. Jangan kirim bootstrap key atau service_role key melalui chat, GitHub, atau frontend.

## Verifikasi setelah proses

1. Pastikan response HTTP 200 dengan status `existing_user_attached`.
2. Pastikan database berisi tepat satu institution, satu profile Admin aktif, dan satu username identity.
3. Pastikan profile terhubung ke Auth UUID di atas, role `admin`, `is_owner=false`, dan `estimate_visible=false`.
4. Pastikan audit log `account.bootstrap_existing_admin_attached` tercatat.
5. Uji login memakai username dan password yang sudah dimiliki.
6. Uji pemuatan dashboard serta akses RLS sesuai tenant.
7. Setelah berhasil, rotasi/hapus `EDUSTAFF_BOOTSTRAP_KEY` dan simpan hasil audit.

## Penanganan hasil

- `401 unauthorized`: key salah/tidak tersedia. Jangan tempelkan key ke chat.
- `409 auth_user_state_mismatch`: jumlah/UUID Auth tidak sesuai. Hentikan proses dan periksa Auth.
- `409 auth_user_not_verified`: email tidak cocok atau belum terkonfirmasi. Jangan lanjutkan.
- `409 bootstrap_not_completed`: RPC gagal atau kondisi database berubah. Periksa database dan log sebelum tindakan lain.
- Koneksi terputus atau hasil tidak jelas: anggap proses mungkin sudah berjalan; periksa database sebelum mencoba ulang.

## Larangan

- Jangan mengundang ulang atau membuat Auth user baru.
- Jangan meminta atau mengubah password pemilik akun.
- Jangan menghapus Auth user untuk mengatasi kegagalan.
- Jangan memanggil function dari frontend.
- Jangan mengulang request sebelum kondisi database diverifikasi.
- Jangan menerapkan SQL, deploy function, atau mengaktifkan akun tanpa persetujuan eksplisit.
