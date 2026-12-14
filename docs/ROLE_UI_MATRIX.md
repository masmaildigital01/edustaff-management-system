# ROLE UI MATRIX — EduStaff

> Status: DRAFT berdasarkan Dokumen 01, Dokumen 04 dan Dokumen 02. Ini matriks tampilan/UX, bukan pengganti RLS. Hak final selalu ditentukan backend dan database.

| Area / aksi | Admin | Pengawas | Staf |
|---|---|---|---|
| Dashboard | Ringkasan operasional lembaga | Dashboard pengawasan menyeluruh | Ringkasan pribadi |
| Profil sendiri | Ya | Ya | Ya |
| Data staf | Kelola sesuai kewenangan | Lihat/awasi sesuai kewenangan | Profil sendiri |
| Undangan akun | Kelola staf dan undangan bila backend provisioning aktif | Otorisasi/lihat sesuai kebijakan | Tidak |
| Ubah role | Tidak melalui UI biasa | Hanya prosedur aman yang disetujui | Tidak |
| Jadwal | Buat/ubah/kelola | Pantau dan intervensi sesuai izin | Lihat jadwal sendiri |
| Tugas & penugasan | Kelola | Pantau/otorisasi | Lihat tugas sendiri, konfirmasi/bukti |
| Agenda | Kelola sesuai izin | Kelola/pantau | Lihat sesuai visibility |
| QR | Tidak menerbitkan kecuali policy mengizinkan (belum diasumsikan) | Terbitkan QR sesuai assignment | Scan QR |
| Presensi | Pantau sesuai izin | Pantau dan putuskan pengecualian | Check-in/out, histori sendiri |
| Koreksi | Proses sesuai kewenangan/policy | Putuskan approval | Ajukan koreksi sendiri |
| Aturan honor | Tidak | Kelola | Tidak |
| Nominal/tarif honor | **Tidak pernah** | Ya, sesuai izin | Hanya estimasi pribadi bila diaktifkan |
| Laporan | Operasional non-sensitif | Laporan sesuai wewenang termasuk honor | Riwayat pribadi |
| Pengaturan | Branding/operasional yang diizinkan | Privasi, honor, kebijakan sensitif | Preferensi pribadi |
| Audit log | Tidak diasumsikan | Baca sesuai policy | Tidak |

## Aturan UI wajib
- Jangan tampilkan route, komponen, modal, tooltip, export, notifikasi, response, atau cache berisi nominal/tarif honor kepada Admin.
- Menu tersembunyi tidak cukup; akses URL langsung dan manipulasi ID wajib ditolak oleh server.
- Jangan menampilkan tombol yang belum memiliki backend. Tampilkan status “Belum tersedia” atau nonaktifkan.
- Kamera dan geolocation hanya diminta ketika Staf memulai presensi; tidak ada pelacakan latar belakang.
- Tindakan kritis membutuhkan konfirmasi, dampak yang jelas, dan prosedur backup/otorisasi sesuai peran.
- Tampilkan tanggal/jam menggunakan timezone lembaga, default Asia/Jakarta.
- UI harus responsif, aksesibel, dengan loading, empty, error, retry dan validasi form.

## Uji role minimum sebelum rilis
1. Admin tidak dapat membaca nominal/tarif dari query/API/export/error/log.
2. Supervisor hanya mengakses satu lembaga dan tindakan sensitif tercatat.
3. Staf tidak dapat membaca data staf lain dengan mengganti UUID/resource ID.
4. Tidak ada pengguna yang dapat mengganti role sendiri.
5. Direct URL navigation tidak melewati otorisasi.
6. Session expiry dan role changes ditangani dengan aman.
