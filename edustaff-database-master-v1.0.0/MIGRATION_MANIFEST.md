# Canonical Migration Manifest — EduStaff Database Master v1.0.0

## How to read this manifest

The active Supabase project has a migration-history ledger with 15 versions. The repository's original 9 SQL files are a baseline package, not the SQL text for those 15 live migration-history entries. The history ledger stores version/name metadata and does not provide a reproducible SQL source archive.

To avoid inventing the original contents of historical migrations, this repository now maintains a **canonical fresh-install chain**: baseline schema migrations 001–009 followed by hardening migrations 010–013. The hardening files consolidate the final intended state represented by later live changes. They are not claimed to be byte-for-byte copies of the original 15 historical SQL files.

## Canonical fresh-install sequence

| Order | File | Responsibility |
|---:|---|---|
| 1 | `20261213000100_foundation.sql` | Schemas, extensions, core types, institution, profiles, invitations |
| 2 | `20261213000200_organization.sql` | Units, classes, locations |
| 3 | `20261213000300_schedules_tasks.sql` | Schedules, tasks, assignments, agendas |
| 4 | `20261213000400_attendance.sql` | QR token and attendance tables |
| 5 | `20261213000500_validation_workflow.sql` | Corrections, approvals, verified activities |
| 6 | `20261213000600_compensation.sql` | Private compensation tables |
| 7 | `20261213000700_system_operations.sql` | Notifications, file metadata, audit log |
| 8 | `20261213000800_security_rls.sql` | Initial RLS and helper functions |
| 9 | `20261213000900_functions_storage.sql` | Workflow functions and Storage buckets |
| 10 | `20261213001000_final_rls_and_storage_policies.sql` | Final tenant-scoped RLS and Storage policies |
| 11 | `20261213001100_secure_api_and_invitation_workflows.sql` | Service-only invitation acceptance, public RPC wrappers, tenant-checked QR/correction |
| 12 | `20261213001200_least_privilege_function_grants.sql` | Least-privilege grants for internal functions and schemas |
| 13 | `20261213001300_final_acl_and_assignment_scope.sql` | Final QR ACL and assignment tenant scope |

## Live history mapping (by recorded version/name)

The following mapping is based on the live migration ledger's recorded names and the final object definitions inspected in the active project. It is a semantic consolidation map, not a claim that the original migration SQL text was recovered.

| Live version | Recorded name | Canonical coverage |
|---|---|---|
| 20261213042749 | add_secure_invitation_acceptance | 011 |
| 20261213042809 | secure_invitation_acceptance_and_username_rls | 011, 012 |
| 20261213042824 | secure_invitation_token_validation | 011 |
| 20261213042904 | expose_service_only_invitation_acceptance_rpc | 011 |
| 20261213042929 | expose_service_only_invitation_acceptance | 011 |
| 20261213045657 | authenticated_business_api_and_tenant_guards | 011 |
| 20261213045742 | service_only_invitation_acceptance_api_wrapper | 011 |
| 20261213045805 | enforce_supervisor_tenant_on_qr_issue | 011, 013 |
| 20261213045820 | remove_ambiguous_legacy_invitation_rpc | 011 |
| 20261213045839 | qr_issuance_institution_boundary | 011, 013 |
| 20261213050035 | remove_ambiguous_invitation_rpc_overload | 011 |
| 20261213055804 | database_master_final_alignment_and_tenant_hardening | 010, 011, 012, 013 |
| 20261213055855 | finalize_attendance_and_correction_api_security | 010, 011 |
| 20261213055923 | least_privilege_client_grants_and_rls_helper_access | 010, 012 |
| 20261213060000 | revoke_unneeded_client_table_privileges | 012, 013 |

## Verification caveats

- The active database was inspected read-only. No canonical migration was replayed against it.
- The 13-file chain has not yet been run against a separate empty database.
- The migration ledger on the original active project will not automatically match the canonical 13-file version numbers. Do not run `supabase migration repair` or manually alter migration history as a substitute for testing.
- The new clean-install project must be used to establish actual execution order, SQL syntax compatibility, and final object equivalence.
- The canonical chain intentionally retains RLS-enabled internal tables without policies where access must be default-deny. This is not a reason to add permissive policies.
