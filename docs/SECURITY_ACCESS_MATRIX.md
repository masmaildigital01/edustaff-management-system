# EduStaff Security and Access Rules

Dokumen ini merangkum aturan keamanan yang wajib dipertahankan. Ini bukan pengganti pemeriksaan policy SQL per tabel.

## Prinsip akses

| Jenis pengguna | Batas akses |
|---|---|
| Anon / belum login | Tidak boleh membaca atau mengubah data aplikasi yang dilindungi |
| Staff | Hanya data lembaganya dan data tugas/kehadiran yang menjadi haknya |
| Admin | Operasional lembaga sesuai kebijakan; tidak boleh melihat rincian honor |
| Supervisor | Pengelolaan lembaga dan fungsi supervisor sesuai izin |
| Service role | Hanya backend tepercaya; tidak pernah dipakai di browser |

## Aturan wajib
1. RLS harus tetap aktif pada seluruh tabel di schema yang diekspos.
2. Setiap operasi harus memeriksa identitas, peran, status akun, dan batas lembaga.
3. Jangan mempercayai `user_metadata` sebagai sumber otorisasi.
4. Schema internal `private` dan `compensation` tidak dibuka ke Data API.
5. Service-role/secret key hanya berada di lingkungan server/secret manager.
6. Setiap fungsi SECURITY DEFINER harus memiliki search_path aman, validasi identitas dan izin, serta hak EXECUTE minimum.
7. Jangan membuat policy luas hanya untuk menghilangkan error akses.
8. Uji akses lintas lembaga, eskalasi peran, akses data honor, dan akses tanpa login.

## Pemeriksaan yang sudah dilaporkan
- RLS aktif pada tabel public.
- Schema private dan compensation tidak memiliki akses schema untuk anon/authenticated.
- Izin tabel internal telah dibatasi.
- Uji SQL dasar schema dan security catalog pernah berjalan tanpa error.

## Belum terbukti
- Semua policy per tabel telah lulus tes perilaku.
- Seluruh role telah diuji dengan JWT nyata.
- Seluruh alur API bisnis telah diuji end-to-end.
- Undangan Admin/Staff dan Storage telah lulus uji nyata.

## Status
Jangan menandai sistem production-ready sebelum seluruh pengujian di atas selesai.
