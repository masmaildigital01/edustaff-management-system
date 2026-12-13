# EduStaff Schema Catalog

Catalog ini dihasilkan dari pemeriksaan langsung database Supabase pada 13 Desember 2026. Ini adalah inventaris tabel, bukan ERD lengkap.

## Ringkasan
- `public`: 21 tabel
- `private`: 1 tabel
- `compensation`: 4 tabel

## Schema public

| Tabel | Kegunaan umum |
|---|---|
| institutions | Data lembaga |
| profiles | Profil pengguna dan peran |
| invitations | Undangan akun |
| institution_settings | Pengaturan lembaga |
| units | Unit kerja |
| classes | Kelas |
| locations | Lokasi dan koordinat |
| schedule_templates | Template jadwal |
| schedule_occurrences | Jadwal yang terjadi |
| task_types | Jenis tugas |
| tasks | Tugas |
| assignments | Penugasan staff |
| agendas | Agenda |
| qr_tokens | Token QR absensi |
| attendance_records | Catatan kehadiran |
| correction_requests | Permintaan koreksi absensi |
| approvals | Keputusan persetujuan |
| verified_activities | Aktivitas yang diverifikasi |
| notifications | Notifikasi |
| file_metadata | Metadata berkas |
| audit_logs | Catatan audit |

## Schema private

| Tabel | Kegunaan umum |
|---|---|
| username_identities | Identitas username yang dinormalisasi; tidak untuk akses langsung frontend |

## Schema compensation

| Tabel | Kegunaan umum |
|---|---|
| rate_rules | Aturan tarif honor |
| rate_snapshots | Salinan tarif untuk perhitungan |
| calculation_runs | Riwayat proses perhitungan |
| estimate_items | Rincian estimasi honor |

## Catatan
- Struktur kolom dan relasi harus selalu diperiksa dari database aktif atau migration final.
- Jangan menganggap nama tabel sebagai izin akses.
- Schema `private` dan `compensation` tidak boleh dibuka langsung ke browser.
- Rincian honor tetap dibatasi sesuai kebijakan peran; Admin tidak boleh memperoleh akses ke rincian tersebut.
