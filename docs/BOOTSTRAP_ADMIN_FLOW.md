# Bootstrap Admin Pertama — Rancangan Implementasi

> Status: DRAFT / BELUM DISETUJUI UNTUK DEPLOY. Source Edge Function dan SQL draft telah disimpan di repository, tetapi belum dideploy atau diterapkan ke database.

## 1. Keputusan desain setelah audit

Tabel `invitations` tidak dipakai untuk Admin pertama karena kolom `invited_by` wajib menunjuk ke profile yang sudah ada. Jangan membuat Supervisor palsu dan jangan mengubah foreign key.

Solusi:
- Auth mengirim undangan email dan membuat Auth user terlebih dahulu.
- RPC database khusus `public.bootstrap_admin_data` membuat institusi, settings, profile Admin berstatus `invited`, mapping username di schema privat, dan audit log dalam satu transaksi.
- Edge Function kedua mengaktifkan profile hanya setelah pengguna terverifikasi dan memiliki sesi Auth.

SQL RPC draft: `docs/BOOTSTRAP_ADMIN_DATA_FUNCTION_DRAFT.sql`.
Audit terperinci: `docs/AUTH_AND_MIGRATION_AUDIT.md`.

## 2. Data Admin

Data berikut disampaikan melalui request runtime, tidak ditanam ke source code/repository:
- Institusi: Pondok Pesantren Al Huda
- Nama: Muhammad Ismail
- Email: ismail2807011@gmail.com
- Username: ismail
- Role: admin
- is_owner: false
- estimate_visible: false
- Password: ditetapkan sendiri oleh pengguna setelah membuka undangan.

## 3. Alur backend

### A. `bootstrap-admin`

File: `supabase/functions/bootstrap-admin/index.ts`.

1. Endpoint hanya menerima POST, membatasi payload, memeriksa origin aplikasi, dan membandingkan header `x-bootstrap-key` dengan secret `EDUSTAFF_BOOTSTRAP_KEY`.
2. Memeriksa bahwa Auth belum memiliki user awal.
3. Memanggil `auth.admin.inviteUserByEmail` dengan redirect `APP_BASE_URL/?flow=invite` agar GitHub Pages memuat entry aplikasi tanpa membutuhkan route server-side `/auth/callback`.
4. Memanggil RPC `public.bootstrap_admin_data` memakai service_role.
5. RPC hanya dapat dipanggil service_role, memakai `search_path = ''`, advisory transaction lock, memeriksa bahwa institusi/profile belum ada dan email Auth cocok, lalu membuat seluruh data aplikasi dalam satu transaksi.
6. Jika RPC gagal, Edge Function mencoba menghapus Auth user yang baru dibuat. Kegagalan kompensasi harus ditangani sebagai insiden operasional; jangan mengulang bootstrap sebelum kondisi Auth/database diperiksa.

### B. Verifikasi dan aktivasi

File: `supabase/functions/activate-bootstrap-admin/index.ts`.

1. Supabase Auth memverifikasi tautan undangan dan mengembalikan sesi ke entry aplikasi dengan query `flow=invite`. Supabase client memakai `detectSessionInUrl: true` untuk memproses sesi dari URL.
2. Frontend mendeteksi `?flow=invite`, memeriksa sesi, lalu memberi pengguna kesempatan menetapkan password menggunakan `supabase.auth.updateUser({ password })`.
3. Setelah email terverifikasi, frontend memanggil Edge Function ini dengan access token sesi.
4. Fungsi memvalidasi JWT melalui Auth, memeriksa `email_confirmed_at`, lalu memastikan profile yang cocok adalah satu-satunya profile lembaga, role Admin, bukan owner, dan masih berstatus invited.
5. Hanya profile tersebut yang diubah menjadi active. Fungsi idempotent jika status sudah active.

### C. Login dan undangan selanjutnya

- Setelah active, pengguna login memakai username + password melalui `username-login`.
- Undangan anggota berikutnya harus memakai provisioning workflow normal yang memerlukan inviter berwenang. Fungsi `accept_invitation` tetap service_role-only.
- Jangan panggil RPC privat atau membawa service_role key ke browser.

## 4. Environment secrets

Konfigurasi runtime Edge Function yang dibutuhkan:
- `EDUSTAFF_BOOTSTRAP_KEY`: secret yang sudah dibuat oleh pemilik project; tidak disimpan di Git.
- `APP_BASE_URL`: URL dasar deployment GitHub Pages yang sudah diverifikasi.
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`: environment server Supabase; jangan salin ke frontend atau repository.

`APP_BASE_URL` harus sama dengan deployment aktual. Redirect entry aplikasi `APP_BASE_URL/?flow=invite` harus diizinkan pada Authentication → URL Configuration → Additional Redirect URLs. Site URL dan `APP_BASE_URL` memakai root GitHub Pages yang sama.

## 5. Auth Dashboard harus diperiksa manual

Konektor tidak menyediakan pembacaan Auth Management configuration. Sebelum mengirim undangan nyata, periksa:
- Site URL dan Additional Redirect URLs.
- Email provider/SMTP dan alamat pengirim.
- Template Invite User menggunakan `{{ .ConfirmationURL }}`.
- Email provider aktif dan kebijakan konfirmasi email.
- Password policy, leaked-password protection bila tersedia, serta rate limits.
- Uji email undangan dan callback memakai akun dummy.

## 6. Gerbang deployment

- [ ] Review SQL draft, lalu buat migration baru menggunakan Supabase CLI di lingkungan kerja. Jangan menerapkan draft ini langsung melalui SQL Editor atau mengubah migration history lama.
- [ ] Terapkan migration pada project target setelah review dan persetujuan perubahan database.
- [ ] Periksa Auth Dashboard dan tetapkan `APP_BASE_URL`.
- [ ] Verifikasi GitHub Actions build setelah perubahan frontend.
- [ ] Review source kedua Edge Function, lalu deploy dengan konfigurasi JWT yang benar: bootstrap-admin `verify_jwt=false` karena memakai secret khusus; activate-bootstrap-admin `verify_jwt=true`.
- [ ] Uji secret salah, request ulang, request paralel, email sudah ada, email gagal terkirim, RPC gagal, rollback gagal, email belum verified, status suspended/disabled, dan activation berulang.
- [ ] Uji login username, role Admin, RLS tenant, dan larangan akses schema compensation.
- [ ] Setelah sukses, hapus/rotasi `EDUSTAFF_BOOTSTRAP_KEY`.

Belum ada migration diterapkan, Edge Function dideploy, Auth user dibuat, email dikirim, atau data database diubah.
