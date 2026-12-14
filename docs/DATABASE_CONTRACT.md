# DATABASE CONTRACT — EduStaff Management System

> **Status: DRAFT / NEEDS SIGN-OFF.** Dokumen ini disusun dari 13 SQL migration kanonis di `supabase/migrations/` dan introspeksi project Supabase yang ditetapkan sebagai database utama frontend. Ini belum menjadi kontrak final yang disetujui untuk coding. Jangan menjalankan DDL atau mengubah schema berdasarkan dokumen ini.

## 1. Identitas sumber

- Repository: `masmaildigital01/edustaff-management-system`, branch `main`.
- Supabase project ref: `lysssrlybypwlbaxgtqt` (nama project: `Edustaff_Management_Syistem_Testing`).
- PostgreSQL: 17.
- Database ini ditetapkan pengguna sebagai database utama frontend EduStaff.
- Migration files: 13 file berurutan `20261213000100`–`20261213001300`.
- Catatan: migration history Supabase kosong. Keadaan ini tidak membuktikan SQL belum pernah diterapkan; cocokkan ledger dengan bukti instalasi sebelum menetapkan status migrasi.

## 2. Aturan penggunaan kontrak

1. Nama tabel/kolom/RPC di bawah berasal dari SQL master dan/atau introspeksi database aktual.
2. Frontend hanya boleh mengakses schema `public` melalui Supabase client sesuai grant dan RLS.
3. Schema `private` dan `compensation` bukan API browser. Jangan melakukan query langsung dari frontend.
4. Semua keputusan presensi, QR, koreksi/approval, dan kalkulasi honor harus tetap server-side.
5. Jangan pernah memasukkan service-role key, database password, JWT secret, atau secret lain ke browser, repository, ZIP, atau log.
6. RLS tetap penentu otorisasi. Menyembunyikan menu bukan kontrol keamanan.
7. Kolom sensitif seperti koordinat GPS, metadata validasi, undangan, audit, dan estimasi honor harus dipakai hanya sesuai tujuan dan izin.

## 3. Enum publik

Nilai berikut didefinisikan oleh migration master:

- `app_role`: `admin`, `supervisor`, `staff`
- `account_status`: `invited`, `active`, `suspended`, `disabled`
- `record_status`: `draft`, `active`, `cancelled`, `archived`
- `attendance_status`: `present`, `late`, `excused`, `rejected`
- `approval_status`: `pending`, `approved`, `rejected`, `cancelled`
- `assignment_status`: `assigned`, `accepted`, `completed`, `cancelled`
- `rate_unit`: `per_activity`, `per_hour`, `per_session`, `fixed`
- `estimate_status`: `draft`, `reviewed`, `void`

Catatan: verifikasi ulang label enum live terhadap migration sebelum membuat union type manual. Utamakan `src/types/database.types.ts` yang digenerate dari project ini.

## 4. Katalog tabel dan kolom

Tipe ditulis ringkas berdasarkan PostgreSQL: `uuid`, `text`, `boolean`, `date`, `time`, `timestamptz`, `numeric`, `integer`, `smallint`, `bigint`, `jsonb`, `bytea`, `enum`, `citext`, `char(3)`.

### Schema public — 21 tabel

| Tabel | Kolom (tipe; ? = nullable) |
|---|---|
| `institutions` | id uuid; name text; slug text; timezone text; currency_code char(3); logo_path text?; is_active boolean; created_at timestamptz; updated_at timestamptz |
| `profiles` | id uuid; auth_user_id uuid; institution_id uuid; role app_role; account_status account_status; full_name text; phone text?; avatar_path text?; is_owner boolean; estimate_visible boolean; created_at timestamptz; updated_at timestamptz; disabled_at timestamptz? |
| `invitations` | id uuid; institution_id uuid; invited_by uuid; email citext; intended_role app_role; token_hash text; expires_at timestamptz; accepted_at timestamptz?; revoked_at timestamptz?; created_at timestamptz |
| `institution_settings` | institution_id uuid; qr_ttl_seconds integer; geofence_radius_m integer; min_gps_accuracy_m integer; late_grace_minutes integer; allow_staff_estimate boolean; retention_days integer; updated_at timestamptz |
| `units` | id uuid; institution_id uuid; name text; description text?; status record_status; created_at timestamptz |
| `classes` | id uuid; institution_id uuid; unit_id uuid?; name text; status record_status; created_at timestamptz |
| `locations` | id uuid; institution_id uuid; name text; latitude numeric; longitude numeric; geofence_radius_m integer?; status record_status; created_at timestamptz |
| `schedule_templates` | id uuid; institution_id uuid; unit_id uuid?; title text; weekday smallint?; starts_at time; ends_at time; effective_from date; effective_until date?; timezone text; status record_status; created_by uuid; created_at timestamptz |
| `schedule_occurrences` | id uuid; institution_id uuid; template_id uuid?; location_id uuid?; title text; starts_at timestamptz; ends_at timestamptz; status record_status; created_at timestamptz |
| `task_types` | id uuid; institution_id uuid; name text; honor_eligible boolean; status record_status |
| `tasks` | id uuid; institution_id uuid; task_type_id uuid?; occurrence_id uuid?; class_id uuid?; title text; description text?; due_at timestamptz?; status record_status; created_by uuid; created_at timestamptz |
| `assignments` | id uuid; institution_id uuid; task_id uuid; staff_profile_id uuid; occurrence_id uuid?; status assignment_status; assigned_at timestamptz; completed_at timestamptz? |
| `agendas` | id uuid; institution_id uuid; title text; description text?; starts_at timestamptz; ends_at timestamptz; visibility text; created_by uuid; created_at timestamptz |
| `qr_tokens` | id uuid; institution_id uuid; assignment_id uuid; occurrence_id uuid; location_id uuid; token_hash bytea; expires_at timestamptz; consumed_at timestamptz?; created_at timestamptz |
| `attendance_records` | id uuid; institution_id uuid; assignment_id uuid; staff_profile_id uuid; occurrence_id uuid; location_id uuid; checked_at timestamptz; status attendance_status; gps_latitude numeric?; gps_longitude numeric?; gps_accuracy_m numeric?; validation_metadata jsonb; created_at timestamptz |
| `correction_requests` | id uuid; institution_id uuid; attendance_id uuid; requested_by uuid; reason text; proposed_status attendance_status?; proposed_checked_at timestamptz?; status approval_status; created_at timestamptz; resolved_at timestamptz? |
| `approvals` | id uuid; institution_id uuid; correction_request_id uuid; decided_by uuid; decision approval_status; reason text?; decided_at timestamptz |
| `verified_activities` | id uuid; institution_id uuid; assignment_id uuid; attendance_id uuid?; verified_by uuid; verified_at timestamptz; quantity numeric; duration_minutes integer?; eligible_for_honor boolean; source_revision integer |
| `notifications` | id uuid; institution_id uuid; recipient_profile_id uuid; title text; body text; read_at timestamptz?; created_at timestamptz |
| `file_metadata` | id uuid; institution_id uuid; owner_profile_id uuid?; bucket_id text; object_path text; mime_type text; size_bytes bigint; created_at timestamptz |
| `audit_logs` | id bigint; institution_id uuid?; actor_profile_id uuid?; action text; entity_table text; entity_id text?; request_id text?; metadata jsonb; created_at timestamptz |

### Schema private — 1 tabel

| Tabel | Kolom |
|---|---|
| `username_identities` | profile_id uuid; username_normalized text; created_at timestamptz |

Tabel ini internal. Username lookup harus melalui mekanisme server-side yang memang disediakan; browser tidak boleh query schema private.

### Schema compensation — 4 tabel

| Tabel | Kolom |
|---|---|
| `rate_rules` | id uuid; institution_id uuid; task_type_id uuid; rate_unit rate_unit; amount numeric; effective_from date; effective_until date?; is_active boolean; created_by uuid; created_at timestamptz |
| `rate_snapshots` | id uuid; rate_rule_id uuid; task_type_id uuid; rate_unit rate_unit; amount numeric; effective_from date; effective_until date?; snapshot_at timestamptz |
| `calculation_runs` | id uuid; institution_id uuid; period_start date; period_end date; status estimate_status; calculated_by uuid; calculated_at timestamptz |
| `estimate_items` | id uuid; calculation_run_id uuid; verified_activity_id uuid; staff_profile_id uuid; rate_snapshot_id uuid?; quantity numeric; calculated_amount numeric; rounding_rule text; created_at timestamptz |

Schema compensation sengaja ditutup dari role browser. Jangan menambahkan akses table/view langsung untuk Admin atau Staf.

## 5. Relasi utama

Foreign key inti dari migration master:

- `profiles.auth_user_id → auth.users.id`; `profiles.institution_id → institutions.id`.
- `institution_settings.institution_id → institutions.id`.
- `units/classes/locations/schedule_templates/schedule_occurrences/task_types/tasks/assignments/agendas` memiliki scope `institution_id → institutions.id`.
- `classes.unit_id → units.id`; `schedule_templates.unit_id → units.id`.
- `schedule_occurrences.template_id → schedule_templates.id`; `schedule_occurrences.location_id → locations.id`.
- `tasks.task_type_id → task_types.id`; `tasks.occurrence_id → schedule_occurrences.id`; `tasks.class_id → classes.id`.
- `assignments.task_id → tasks.id`; `assignments.staff_profile_id → profiles.id`; `assignments.occurrence_id → schedule_occurrences.id`.
- `qr_tokens.assignment_id → assignments.id`; `qr_tokens.occurrence_id → schedule_occurrences.id`; `qr_tokens.location_id → locations.id`.
- `attendance_records.assignment_id → assignments.id`; `attendance_records.staff_profile_id → profiles.id`; `attendance_records.occurrence_id → schedule_occurrences.id`; `attendance_records.location_id → locations.id`.
- `correction_requests.attendance_id → attendance_records.id`; `correction_requests.requested_by → profiles.id`; `approvals.correction_request_id → correction_requests.id`; `approvals.decided_by → profiles.id`.
- `verified_activities.assignment_id → assignments.id`; `verified_activities.attendance_id → attendance_records.id`; `verified_activities.verified_by → profiles.id`.
- `notifications.recipient_profile_id → profiles.id`; `file_metadata.owner_profile_id → profiles.id`; `audit_logs.actor_profile_id → profiles.id`.
- Schema compensation mengacu ke `task_types`, `verified_activities`, dan `profiles` sesuai migration.

## 6. RPC / fungsi

Browser-facing RPC yang ditetapkan migration:

| RPC | Parameter | Return | Penggunaan UI |
|---|---|---|---|
| `api_issue_qr` | `p_assignment_id uuid, p_occurrence_id uuid, p_location_id uuid` | text | Supervisor membuat token QR untuk penugasan/kejadian/lokasi yang sah |
| `api_claim_attendance` | `p_token text, p_lat numeric, p_lon numeric, p_accuracy numeric` | uuid | Staf mengirim token QR dan posisi saat check-in |
| `api_request_attendance_correction` | `p_attendance_id uuid, p_reason text, p_status attendance_status, p_checked_at timestamptz` | uuid | Staf mengajukan koreksi presensi miliknya |
| `api_decide_correction` | `p_request_id uuid, p_decision approval_status, p_reason text` | void | Supervisor menyetujui/menolak koreksi |
| `api_calculate_estimate` | `p_start date, p_end date` | uuid | Supervisor menjalankan kalkulasi periode |
| `accept_invitation` | `p_invitation_id uuid, p_auth_user_id uuid, p_full_name text, p_username text, p_token text` | uuid | **Service-role backend only**; tidak boleh dipanggil browser |

RPC publik di atas memeriksa sesi terautentikasi dan meneruskan otorisasi ke fungsi private. Signature harus diverifikasi lagi dengan `src/types/database.types.ts` sebelum implementasi.

## 7. RLS dan akses

- Migration mengaktifkan RLS pada tabel aplikasi; project live telah diperiksa dan RLS aktif pada 26 tabel.
- Policy yang ditemukan pada schema public mencakup SELECT/INSERT/UPDATE/DELETE sesuai tabel; workflow presensi/koreksi sebagian besar read-only dari client dan perubahan dilakukan lewat RPC.
- `qr_tokens` tidak memiliki policy browser. Ini deny-by-default dan jangan dibuka langsung.
- `private.username_identities` dan seluruh tabel `compensation` tidak boleh diakses browser.
- Admin tidak boleh memperoleh tarif/nominal honor melalui query, response, export, error, log, atau cache.
- Staf hanya boleh melihat data pribadi/penugasan yang diizinkan.
- Supervisor memiliki akses pengawasan dan honor sesuai policy/server functions.
- **PENTING:** daftar policy saja tidak membuktikan seluruh predicate/role behavior aman. Audit ekspresi policy dan uji tiga role (termasuk IDOR) tetap wajib sebelum rilis.

## 8. Storage buckets (live)

| Bucket | Public | Batas | MIME |
|---|---:|---:|---|
| `institution-logos` | Ya | 2 MiB | PNG, JPEG, WebP, SVG |
| `profile-photos` | Tidak | 5 MiB | PNG, JPEG, WebP |
| `task-evidence` | Tidak | 10 MiB | PNG, JPEG, WebP, PDF |

File privat memerlukan policy dan mekanisme akses privat yang sesuai. Jangan membuat public URL untuk bucket privat.

## 9. Mismatch dan batasan yang diketahui

1. Migration history project Supabase kosong, sementara repository berisi 13 migration kanonis. Jangan menganggap ledger telah direkonsiliasi.
2. `account-provisioning` Edge Function disebut pada handoff, tetapi belum terdaftar di project Supabase. Undangan/acceptance belum siap dipakai dari UI.
3. Lima public RPC `api_*` menggunakan SECURITY DEFINER. Ini bukan otomatis kerentanan; tetap perlu review isi helper, grants, policy, dan uji otorisasi tiga role.
4. Database type file pada repository sebelumnya terkonfirmasi sama dengan hasil generate ketika diperiksa; generate ulang setelah perubahan schema.
5. Kontrak ini belum mencakup seluruh predicate policy, semua CHECK/UNIQUE/index, trigger detail, dan konfigurasi Auth redirect. Lengkapi sebelum status FINAL.

## 10. Gerbang persetujuan

Status berubah menjadi FINAL hanya setelah:
- Semua 13 migration dibandingkan dengan schema live dan bukti instalasi.
- Semua FK, enum, constraints, triggers, grants, RLS predicates, RPC signatures dan Storage policies diverifikasi.
- Alur Auth/username/invitation dipastikan memiliki backend yang aktif.
- Tiga role diuji dengan akun dummy; termasuk IDOR dan larangan akses honor Admin.
- Pemilik produk menyetujui kontrak secara tertulis.

**Tidak ada perubahan database yang dilakukan saat menyusun dokumen ini.**
