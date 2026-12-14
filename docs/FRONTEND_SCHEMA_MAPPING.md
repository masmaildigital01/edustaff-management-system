# FRONTEND SCHEMA MAPPING — EduStaff

> Status: DRAFT. Pemetaan fitur di bawah mengikuti Dokumen 01, Dokumen 04, migration master, dan database project utama. Endpoint yang belum ada ditandai BLOCKED. Jangan menulis query/CRUD sebelum DATABASE_CONTRACT berstatus FINAL.

## Prinsip
- Gunakan Supabase JS melalui service/repository layer; jangan sebar query di komponen.
- Hanya schema public yang dapat dipertimbangkan untuk akses browser dan itu pun harus sesuai RLS.
- Jangan akses private.username_identities atau schema compensation langsung.
- QR, validasi presensi, koreksi/approval dan kalkulasi honor final melalui RPC server-side.
- Pagination/filter server-side untuk daftar besar; handle loading, empty, error, retry dan session expiry.

## Peta modul

| Modul / halaman | Objek public / RPC | Batas integrasi |
|---|---|---|
| Login/session | Supabase Auth; profiles untuk profil role setelah login | Username/password memerlukan pemetaan username server-side. Belum boleh mengakses private.username_identities langsung. |
| Lupa username | Belum ada RPC/endpoint publik terverifikasi | BLOCKED sampai alur verifikasi aman disediakan. |
| Lupa/reset password | Supabase Auth recovery | Perlu verifikasi konfigurasi email, redirect URL, expiry, rate limit, dan template Auth. |
| Profil | profiles | Hanya field dan baris yang diizinkan RLS; perubahan field sensitif tidak boleh dari client. |
| Dashboard Admin | profiles, schedule_occurrences, tasks, assignments, attendance_records, correction_requests, agendas, notifications | Ringkasan operasional tanpa nilai/tarif honor. Predicate RLS harus dites. |
| Dashboard Pengawas | Objek dashboard yang sama + approvals, audit_logs; RPC honor | Scope lembaga dan hak Supervisor harus diverifikasi. |
| Dashboard Staf | assignments, tasks, schedule_occurrences, agendas, attendance_records, notifications | Hanya penugasan, agenda, histori dan notifikasi yang diizinkan untuk pengguna itu. |
| Data staf | profiles, units, classes | Kolom/aksi berdasarkan RLS; role change tidak boleh dilakukan lewat update profil biasa. |
| Undangan akun | invitations + Edge Function account-provisioning yang direncanakan | BLOCKED: Edge Function belum terdaftar. accept_invitation hanya service_role. |
| Jadwal | schedule_templates, schedule_occurrences, locations, units, classes | Pastikan generate occurrence, perubahan historis dan timezone; jangan mengarang recurrence RPC. |
| Tugas & penugasan | task_types, tasks, assignments, verified_activities | Admin/Supervisor actions hanya sesuai policy; workflow verifikasi perlu uji server. |
| Agenda | agendas, locations | Visibility dan scope harus sesuai RLS; validasi waktu. |
| QR presensi | api_issue_qr, qr_tokens (tidak dibaca browser) | Hanya Supervisor yang sah menerbitkan QR; token mentah hanya ditampilkan sesuai flow aman, hash tidak dibaca. |
| Check-in | api_claim_attendance, attendance_records | Minta kamera/lokasi hanya saat aksi; validasi final server-side. |
| Koreksi | correction_requests, approvals, api_request_attendance_correction, api_decide_correction | Staf mengajukan; Supervisor memutuskan; Admin hanya sesuai policy. |
| Honor | api_calculate_estimate; data compensation hanya server-side | Supervisor saja untuk aturan, kalkulasi, rincian, ekspor. Staf hanya estimasi diri bila diaktifkan. Admin tidak pernah menerima nominal/tarif. |
| Laporan | Objek public sesuai role + fungsi backend yang disetujui | Export wajib menerapkan permission; Admin non-sensitive only. |
| Notifikasi | notifications | Recipient-scoped; jangan bocorkan isi antar pengguna. |
| Branding | institutions, institution_settings, Storage institution-logos | Bucket logo public; upload hanya pihak berwenang sesuai policy. |
| Foto profil | file_metadata, Storage profile-photos | Private bucket; signed URL / mekanisme privat dan policy wajib diverifikasi. |
| Bukti tugas | file_metadata, Storage task-evidence | Private bucket; akses sesuai penugasan/role, MIME/size divalidasi. |
| Audit | audit_logs | Read hanya sesuai policy Supervisor; tidak menulis audit dari browser untuk aksi sensitif. |

## Urutan implementasi setelah kontrak FINAL
1. Auth/session + pemuatan profil dan role.
2. Layout dan navigasi role-aware.
3. Profil dan data lembaga.
4. Dashboard operasional.
5. Jadwal, tugas, penugasan, agenda.
6. Presensi QR/GPS dan koreksi.
7. Honor sesuai role.
8. Laporan, notifikasi, Storage, pengaturan.

## Blocker sebelum modul terkait
- Auth username mapping dan recovery belum disahkan dari sisi endpoint/config.
- account-provisioning Edge Function belum aktif.
- RLS predicates belum diuji dengan tiga akun role.
- Honor endpoints selain api_calculate_estimate (misalnya baca rincian/aturan) belum teridentifikasi pada daftar RPC publik.
- Recurrence generator untuk schedule_templates belum dipetakan ke fungsi/worker terverifikasi.
- Tidak boleh menambah RPC/table baru untuk menutupi gap tanpa kembali ke tahap database dan persetujuan pemilik produk.
