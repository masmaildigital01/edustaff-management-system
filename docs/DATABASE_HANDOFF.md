# EduStaff Database Handoff

## Tujuan
Dokumen ini menjadi kontrak awal untuk pengembang frontend. Implementasi harus mengikuti SQL Master v1.0.0 dan schema Supabase target yang benar-benar digunakan.

## Proyek dan lingkungan
- Original Supabase project inspected during database preparation: `qsidndmpktltegowdjry`, PostgreSQL 17.x.
- User reports successful clean installation and manual functional tests on a separate Supabase account/project.
- Confirm the exact Supabase project ref intended for frontend deployment before configuring the frontend. Never assume it is the original project.
- Default institution timezone: Asia/Jakarta.
- Default currency: IDR.

## Source of truth
1. Canonical migrations: `supabase/migrations/`, 13 files in timestamp order.
2. Migration rationale and historical mapping: `edustaff-database-master-v1.0.0/MIGRATION_MANIFEST.md`.
3. Table inventory: `docs/SCHEMA_CATALOG.md`.
4. Security boundaries: `docs/SECURITY_ACCESS_MATRIX.md`.
5. Public schema TypeScript types: `src/types/database.types.ts`. Regenerate from the actual frontend target Supabase project if its schema differs.
6. Installation and SQL tests: `edustaff-database-master-v1.0.0/INSTALLATION_AND_TEST_GUIDE.md` and `supabase/tests/`.

## Schemas
- `public`: application tables accessed only under grants and RLS.
- `private`: internal helper functions and username identity data; do not expose to browser.
- `compensation`: sensitive compensation data; do not expose directly to browser.
- `storage`: files use bucket-specific access policies.

## Frontend authentication and security
1. Use Supabase publishable key (or legacy anon key where applicable) in public frontend configuration only.
2. Never put service-role/secret key, database password, JWT secret, or Edge Function secret in browser code or Git.
3. Use the authenticated user's session for database calls. RLS is mandatory.
4. Do not trust role values supplied by local storage, URL parameters, or user-editable metadata.
5. The database must enforce role, account status, and institution boundaries. Hiding a button/page is not security.
6. Handle loading, empty, success, and error states for every database operation.

## Business RPC contract

Use the public wrappers as the browser RPC entry points; never call private functions directly:
- `public.api_issue_qr(p_assignment_id, p_occurrence_id, p_location_id)`
- `public.api_claim_attendance(p_token, p_lat, p_lon, p_accuracy)`
- `public.api_request_attendance_correction(p_attendance_id, p_reason, p_status, p_checked_at)`
- `public.api_decide_correction(p_request_id, p_decision, p_reason)`
- `public.api_calculate_estimate(p_start, p_end)`

Use generated TypeScript types or inspect final SQL signatures for exact argument and return types before implementation. Do not invent table columns or RPC behavior.

## Invitation provisioning
- Account invitations are handled by the trusted `account-provisioning` Supabase Edge Function.
- Invitation acceptance is service-role-only and must never be invoked directly by the browser.
- Frontend may start invitation creation only from an authenticated Supervisor session, according to the Edge Function request contract.
- Inspect the deployed Edge Function source and request/response shape before implementing the client.
- Never put service-role credentials in frontend configuration.

## Roles
- Supervisor: institution owner/manager according to database permissions.
- Admin: operational management within allowed policy; no access to detailed compensation.
- Staff: only permitted institution data and assigned work/attendance.
- Cross-institution access must be denied.

## Storage
- `institution-logos`: public bucket, max 2 MB, allowed PNG/JPEG/WebP/SVG.
- `profile-photos`: private bucket, max 5 MB, allowed PNG/JPEG/WebP.
- `task-evidence`: private bucket, max 10 MB, allowed PNG/JPEG/PDF.
- Private object downloads must use authorized authenticated access or short-lived signed URLs. Do not make private buckets public.
- Verify actual policy names and file paths in the target project before coding upload/delete flows.

## QA status
- User reports clean installation and manual functional testing succeeded.
- Assistant has not independently inspected the second project's logs or role-specific test evidence.
- Frontend integration QA remains required: login/logout, invite acceptance, role isolation, institution isolation, QR+GPS attendance, correction approvals, compensation visibility, and Storage upload/download.
- Do not label the product production-ready until integrated QA and final security review pass.
