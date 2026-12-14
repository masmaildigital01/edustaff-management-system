# Bootstrap Admin Pertama — Rancangan Implementasi

> Status: DRAFT / BELUM DISETUJUI UNTUK DEPLOY. Dokumen ini merangkum hasil audit project Supabase utama pada 14 Desember 2026. Tidak ada perubahan database atau pembuatan akun saat dokumen ini disusun.

## 1. Kondisi aktual yang diperiksa

- Supabase project ref: `lysssrlybypwlbaxgtqt`.
- `auth.users`, `public.profiles`, dan `public.institutions` masing-masing berjumlah 0 saat audit.
- Migration ledger Supabase kosong. Ini bukan bukti bahwa migration SQL tidak pernah diterapkan; perlu rekonsiliasi dengan 13 file migration kanonis di repository.
- Edge Function aktif yang ditemukan hanya `username-login`.
- `account-provisioning` tidak ditemukan pada daftar Edge Function aktif.
- Fungsi `private.accept_invitation` adalah SECURITY DEFINER, membatasi pemanggil ke `service_role`, mensyaratkan email Auth sudah terverifikasi, memvalidasi token undangan, lalu membuat profile berstatus `active` dan identitas username.
- `public.invitations.invited_by` NOT NULL dan memiliki FK ke `public.profiles(id)`. Karena belum ada profile pertama, tabel invitations tidak dapat dipakai untuk mengundang dirinya sendiri tanpa membuat aktor/profile awal.
- `profiles.is_owner=true` dibatasi untuk role `supervisor`. Keputusan produk yang disepakati tetap `role=admin, is_owner=false`.
- Login username membaca `private.username_identities` melalui service role dan hanya mengizinkan profile `account_status='active'`.

## 2. Data Admin pertama yang sudah disepakati

- Institusi: Pondok Pesantren Al Huda
- Nama: Muhammad Ismail
- Email: ismail2807011@gmail.com
- Username: ismail
- Role: admin
- is_owner: false
- estimate_visible: false
- Password: ditetapkan sendiri oleh pengguna melalui undangan Auth; tidak dikirim atau disimpan dalam chat.

## 3. Rancangan alur yang direkomendasikan

Karena tabel invitations mensyaratkan inviter yang sudah ada, bootstrap pertama dipisahkan dari undangan anggota biasa. Tidak perlu mengubah FK atau membuat akun Supervisor bayangan.

### A. Edge Function `bootstrap-admin` (satu kali)

1. Dipanggil manual oleh pemilik proyek melalui Supabase Dashboard Function Tester atau pemanggil tepercaya. Jangan panggil dari halaman publik frontend.
2. Memvalidasi `EDUSTAFF_BOOTSTRAP_KEY` dari header request terhadap secret di Edge Function environment. Secret tidak pernah ditulis ke repository, browser, atau chat.
3. Menolak request selain POST, memvalidasi payload yang diizinkan, dan mengembalikan pesan generik.
4. Memastikan database belum memiliki institusi/profil dan tidak ada Auth user awal yang sudah dibuat untuk bootstrap ini. Slug institusi harus tetap/unik agar dua request bersamaan tidak dapat membuat dua bootstrap.
5. Mengirim undangan email melalui Supabase Auth Admin API; tidak menetapkan password dan tidak mengaktifkan email secara manual.
6. Membuat institusi, pengaturan default, profile `admin` dengan status `invited`, `is_owner=false`, `estimate_visible=false`, serta mapping username pada schema `private`.
7. Menulis audit log bootstrap dengan actor null dan metadata minimum yang tidak mengandung token/secret.
8. Jika pembuatan data gagal setelah Auth user dibuat, melakukan kompensasi/rollback terkontrol dan melaporkan kegagalan tanpa membocorkan detail internal.
9. Setelah sukses, bootstrap harus terkunci oleh kondisi database (institusi/profil sudah ada) dan secret bootstrap dihapus/dirotasi secara manual.

Catatan: operasi Auth Admin dan beberapa insert Postgres tidak otomatis satu transaksi. Implementasi harus punya strategi idempotensi, pembersihan kegagalan parsial, dan perlindungan request bersamaan sebelum deployment.

### B. Email verification dan aktivasi

1. Admin membuka undangan email dan menetapkan password sendiri melalui hosted Supabase Auth flow.
2. Setelah email terverifikasi dan sesi Auth tersedia, halaman callback aplikasi memanggil Edge Function khusus `activate-bootstrap-admin` dengan access token sesi.
3. Fungsi memverifikasi JWT melalui Supabase Auth (bukan mempercayai user ID/email dari request), mengambil user dari Auth, memastikan email telah terverifikasi, lalu mencocokkan `auth_user_id` dan email dengan profile bootstrap yang masih berstatus `invited`.
4. Fungsi hanya mengaktifkan profile bootstrap yang cocok, secara idempotent, dan menolak role/status lain.
5. Setelah status menjadi `active`, login username dapat digunakan. Sebelum itu, `username-login` tetap menolak login.

### C. Undangan anggota berikutnya

Undangan Admin/Staff/Supervisor setelah Admin pertama harus memakai alur provisioning normal yang berbeda, dengan inviter terautentikasi dan berwenang. Fungsi `accept_invitation` tetap hanya dipanggil backend service-role setelah email diverifikasi. Jangan memanggil fungsi tersebut langsung dari browser.

## 4. Pengamanan wajib sebelum implementasi

- Verifikasi CORS origin aplikasi yang diizinkan; jangan memakai wildcard untuk endpoint bootstrap.
- Batasi metode, ukuran body, format email/username, dan rate/attempts.
- Gunakan constant-time comparison bila memungkinkan untuk bootstrap secret; jangan log header secret.
- Jangan mengembalikan apakah email/username tertentu terdaftar pada endpoint login.
- Jangan expose `private` atau `compensation` schema kepada browser.
- Jangan menaruh service-role key atau `EDUSTAFF_BOOTSTRAP_KEY` pada frontend/GitHub.
- Jangan menambah policy RLS luas untuk mempermudah bootstrap.
- Admin tidak boleh menerima nominal/tarif/rincian honor melalui query, RPC, export, error, atau cache.
- Audit grant tabel secara terpisah: hasil introspeksi saat ini menunjukkan grant tabel public untuk `anon` dan `authenticated`, sementara policy yang diperiksa membatasi policy ke `authenticated`. Ini perlu hardening/review terencana, tetapi tidak boleh diubah tanpa menilai seluruh tabel dan migration.
- Uji skenario gagal parsial, request ganda, email sudah terdaftar, secret salah, email belum verified, token invalid, dan bootstrap dipanggil setelah institusi pertama ada.

## 5. Gerbang sebelum deployment

- [ ] Cocokkan seluruh 13 migration dengan schema live; ledger kosong harus direkonsiliasi.
- [ ] Periksa definisi Auth redirect URL dan template undangan untuk URL GitHub Pages yang benar.
- [ ] Pastikan mekanisme rollback/idempotensi dan perlindungan concurrency.
- [ ] Implementasikan dan review kedua Edge Function tanpa memasukkan secrets ke Git.
- [ ] Deploy ke project yang benar dan uji menggunakan email/akun dummy terlebih dahulu bila memungkinkan.
- [ ] Verifikasi aktivasi, login username, logout, status akun, role Admin, RLS, dan larangan akses honor.
- [ ] Setelah bootstrap sukses, hapus/rotasi `EDUSTAFF_BOOTSTRAP_KEY` dan verifikasi endpoint tidak dapat dipakai ulang.

## 6. Status keputusan

Rancangan ini adalah jalur teknis yang disarankan untuk mengatasi FK `invitations.invited_by` tanpa mengubah skema database. Ini belum merupakan persetujuan untuk deployment. Tidak ada DDL, Edge Function, Auth user, institusi, profile, atau invitation yang dibuat saat audit ini.
