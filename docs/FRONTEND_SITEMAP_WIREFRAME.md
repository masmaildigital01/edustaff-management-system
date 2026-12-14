# FRONTEND SITEMAP & WIREFRAME — EduStaff

> Status: DRAFT — informasi arsitektur halaman, belum desain final dan belum coding. Mengikuti Dokumen 01, Dokumen 04, dan database contract draft.

## 1. Struktur navigasi

### Publik / belum login
- Login
- Lupa username (menunggu endpoint verifikasi aman)
- Lupa password
- Reset password / verifikasi undangan (bergantung konfigurasi Supabase Auth dan provisioning backend)

### Area setelah login
- Dashboard (dialihkan berdasarkan role)
- Aktivitas saya
  - Jadwal saya
  - Tugas saya
  - Agenda
  - Presensi
  - Riwayat presensi
  - Pengajuan koreksi
- Operasional (Admin dan Pengawas sesuai permission)
  - Data staf
  - Unit dan kelas
  - Jadwal
  - Tugas dan penugasan
  - Agenda lembaga
  - Lokasi presensi
  - Presensi dan koreksi
  - Laporan operasional
- Pengawasan (Pengawas saja)
  - Ringkasan lembaga
  - Persetujuan koreksi
  - Aturan honor
  - Kalkulasi honor
  - Rincian dan ekspor honor
  - Audit log
- Pengaturan
  - Identitas lembaga dan branding
  - Pengaturan presensi
  - Profil saya
  - Preferensi/notifikasi
- Bantuan
  - Panduan penggunaan
  - Troubleshooting
  - Informasi versi

Menu yang tampil harus disaring berdasarkan role, tetapi akses route dan data tetap ditentukan server/RLS.

## 2. Wireframe konseptual — mobile-first

### Login
- Header logo/nama lembaga (konfigurasi)
- Form username dan password
- Tombol tampil/sembunyikan password
- Tombol masuk
- Tautan pemulihan akun
- Area pesan validasi/error/loading
- Tidak menampilkan apakah username/email tertentu terdaftar

### Dashboard Admin
- Header: nama lembaga, notifikasi, profil
- Kartu ringkasan: staf aktif, jadwal hari ini, tugas berjalan, presensi hari ini
- Daftar koreksi menunggu (hanya informasi yang diizinkan)
- Agenda terdekat
- Aktivitas terbaru
- Tidak ada nominal/tarif/estimasi honor

### Dashboard Pengawas
- Header dan identitas lembaga
- Kartu ringkasan aktivitas dan kehadiran
- Tren kehadiran
- Antrian koreksi/persetujuan
- Ringkasan kalkulasi honor (sensitif)
- Akses laporan dan audit
- Konfirmasi untuk tindakan berisiko

### Dashboard Staf
- Sapaan dan profil
- Jadwal/tugas terdekat
- Status presensi hari ini
- Aksi presensi utama
- Agenda/pengumuman
- Notifikasi
- Estimasi pribadi hanya jika policy/feature flag mengizinkan

### Daftar data (staf, tugas, jadwal, agenda)
- Judul halaman dan tombol aksi yang diizinkan
- Pencarian/filter server-side
- List/card responsif
- Pagination
- Empty state, loading, error + retry
- Detail melalui halaman/panel
- Form create/edit dengan validasi dan konfirmasi

### Presensi
- Pilih penugasan yang memenuhi syarat
- Minta izin kamera/lokasi saat pengguna menekan mulai presensi
- Scanner QR
- Tampilkan akurasi lokasi dan status pemeriksaan tanpa pelacakan latar belakang
- Kirim token/koordinat ke RPC server
- Hasil berhasil/gagal beserta alasan yang aman
- Tautan ajukan koreksi jika tersedia

### Honor — Pengawas
- Pilih periode
- Jalankan kalkulasi
- Tampilkan status proses
- Rincian tervalidasi
- Ekspor dengan konfirmasi
- Staf hanya mendapat tampilan estimasi pribadi bila diaktifkan; Admin tidak memiliki halaman honor bernominal.

## 3. Pola layout responsif
- Mobile: top app bar, konten satu kolom, navigasi bawah untuk 4–5 area utama, aksi primer mudah dijangkau.
- Tablet: sidebar ringkas atau navigation rail, konten 1–2 kolom.
- Desktop: sidebar penuh, top bar, area konten dengan grid.
- Tabel desktop berubah menjadi card/list pada layar kecil; jangan memaksa scroll horizontal untuk aksi penting.
- Semua form memakai label, helper text, validasi, focus state, dan status submit.

## 4. Halaman yang belum boleh diaktifkan
- Undangan/aktivasi akun sampai Edge Function account-provisioning aktif dan diuji.
- Lupa username sampai endpoint verifikasi aman tersedia.
- Pengaturan aturan/rincian honor sampai service backend dan policy aksesnya terverifikasi.
- Recurrence jadwal sampai generator occurrence/operasionalnya dipastikan.
- Ekspor sensitif sampai pengujian izin dan redaksi selesai.

## 5. Keputusan yang masih perlu persetujuan
- Nama/ikon navigasi final.
- Apakah bottom navigation Staf berisi Beranda, Jadwal, Presensi, Tugas, Profil.
- Detail branding awal (warna/logo) dari konfigurasi lembaga.
- Pilihan hosting dan URL deployment final.
