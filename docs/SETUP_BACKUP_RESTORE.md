# EduStaff Supabase Setup, Backup, and Restore

## Status panduan
Panduan ini merupakan kerangka operasional. Instalasi bersih belum dapat dinyatakan siap sampai seluruh migration final dari repository tersedia dan diuji pada database kosong.

## Persiapan
1. Buat proyek Supabase baru pada organisasi yang benar.
2. Catat Project URL dan publishable key.
3. Simpan secret backend (termasuk service-role key bila memang diperlukan backend) di pengelola secret, bukan di repository.
4. Pastikan schema Data API yang diekspos hanya schema yang memang diperlukan.
5. Jangan mengaktifkan akses langsung untuk schema internal.

## Konfigurasi aplikasi
- Frontend hanya memakai publishable key.
- Backend/Edge Functions membaca secret dari environment secrets.
- File `.env.example` hanya berisi nama variabel dan placeholder, tanpa nilai rahasia.
- Jangan commit file `.env` lokal.

## Instalasi database
1. Gunakan migration final yang telah ditinjau dari folder `supabase/migrations`.
2. Jalankan migration secara berurutan pada proyek uji yang kosong.
3. Pastikan extension, enum, schema, tabel, index, trigger, function, grants, RLS, dan Storage policies terbentuk.
4. Jalankan seluruh SQL tests.
5. Bandingkan hasil instalasi dengan schema proyek sumber.
6. Jangan menjalankan ulang SQL ad-hoc ke proyek aktif sebelum ada migration teruji dan rencana rollback.

**Penting:** Saat dokumen ini dibuat, inventaris migration di repository belum lengkap/terverifikasi. Jangan gunakan dokumen ini sebagai instruksi instalasi produksi.

## Backup
- Aktifkan dan tinjau jadwal backup sesuai paket Supabase.
- Untuk kebutuhan tambahan, lakukan ekspor database terjadwal melalui prosedur resmi dan simpan terenkripsi.
- Backup file Storage perlu diperlakukan terpisah dari backup database.
- Simpan salinan backup di lokasi dengan akses terbatas dan retensi yang ditentukan.
- Jangan menyimpan kredensial di file backup yang dibagikan.

## Restore
1. Pilih backup dan pastikan tanggal serta cakupannya.
2. Pulihkan ke proyek terpisah terlebih dahulu bila memungkinkan.
3. Verifikasi schema, data, Auth, Storage object, dan policies.
4. Jalankan smoke/security tests.
5. Alihkan aplikasi hanya setelah hasil pemulihan diverifikasi.
6. Catat waktu, operator, dan hasil restore.

## Kriteria operasional
Lakukan uji restore berkala. Backup yang belum pernah diuji pemulihannya belum dapat dianggap sebagai prosedur pemulihan yang terbukti.
