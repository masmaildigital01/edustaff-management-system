# Migration Reconstruction Audit — EduStaff Database Master v1.0.0

Audit date: 2026-12-13  
Supabase project: `edustaff-management-system` (`qsidndmpktltegowdjry`)  
Repository: `masmaildigital01/edustaff-management-system`

## Verified findings

- Supabase project status: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Supabase migration history contains 15 entries, from `20261213042749` through `20261213060000`.
- The repository currently stores 9 baseline SQL files under `edustaff-database-master-v1.0.0/supabase/migrations/` (versions `20261213000100` through `20261213000900`).
- The repository also stores 5 SQL tests under `edustaff-database-master-v1.0.0/supabase/tests/`.
- None of the 15 migration-history entries currently has a corresponding SQL file in that migration directory. The baseline 9 files also do not appear in the live Supabase migration history.
- This means the repository migration chain and the active database migration history are not aligned. The 15 history rows are not a substitute for their SQL source files.
- The active application schema includes 21 public tables, 1 private table, and 4 compensation tables. All inspected application tables have RLS enabled.
- The active database has the three expected Storage buckets: public `institution-logos`, private `profile-photos`, and private `task-evidence`.
- The deployed `account-provisioning` Edge Function is active at version 3 with JWT verification enabled.
- A service-role-only `public.accept_invitation(...)` wrapper exists and delegates to `private.accept_invitation(...)`; the wrapper's ACL grants execution only to `postgres` and `service_role`.

## Security review notes

- Supabase Security Issues reports leaked-password protection disabled. Enable it in Supabase Auth settings before production use.
- Five authenticated-facing `public.api_*` RPC wrappers are flagged because they are `SECURITY DEFINER`. Their definitions currently check for a non-null, non-anonymous authenticated user and delegate to private functions that enforce profile/role/tenant rules. Keep these wrappers only after dedicated role and cross-institution tests; do not weaken the private schema boundary merely to clear the linter warning.
- `private` and `compensation` remain non-public schemas. Client access to compensation tables is revoked; the four compensation tables have RLS enabled.
- Storage policies currently allow inserts and reads for the intended paths. No update/delete policies were found for Storage objects; verify whether the product requires replacing or deleting uploaded files.
- The `citext` extension is installed in schema `extensions` on the active database. The baseline migration currently requests `citext` in `public`; reconcile this before claiming reproducible installation.

## Required work before a clean-install claim

1. Reconcile the baseline SQL with the live database definitions (tables, constraints, indexes, enums, functions, triggers, grants, RLS policies, Storage buckets and policies, extensions).
2. Reconstruct and version the 15 SQL changes currently present only in Supabase migration history, or intentionally consolidate them into a documented canonical fresh-install chain with equivalent final schema and behavior.
3. Move or copy the canonical migration chain to the standard repository path `supabase/migrations/` and document the exact supported install command.
4. Run the complete chain against a genuinely empty, isolated Supabase database. Do not use the active project for this test.
5. Run schema/security/behavioral tests and compare the resulting schema, policies, function signatures, grants, and Storage configuration with the active project.
6. Regenerate `src/types/database.types.ts` after the canonical schema is finalized.
7. Update handoff and setup documents only after these checks pass.

## Current completion status

- Migration source inventory: complete.
- Migration reconstruction: not yet complete.
- Fresh database installation test: not yet performed.
- Final security and behavior review: in progress.
- Production readiness: not approved.

No production database reset, migration replay, invitation email, or destructive change was performed during this audit.
