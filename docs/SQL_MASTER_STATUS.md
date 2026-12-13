# EduStaff SQL Master Template — Status

Last reviewed: 2026-12-13

## Current status

The SQL Master Template and Supabase handoff is **in progress**. This document is a status record, not a production-readiness declaration.

## Supabase project

- Project: `edustaff-management-system`
- Project ref: `qsidndmpktltegowdjry`
- PostgreSQL: 17.x

## Confirmed work reported during project execution

- Initial database migrations were run in the hosted Supabase project.
- Row Level Security (RLS) was enabled across the `public` tables.
- Internal schemas `private` and `compensation` are intentionally not exposed for direct client access.
- Storage policies were reviewed and tightened.
- Account invitation provisioning and business API entry points were prepared.
- Basic schema/security SQL checks were run successfully.

These checks do not constitute full end-to-end or production validation.

## Remaining database handoff work

1. Inventory the actual repository migration files and compare them with the live Supabase schema, functions, grants, and policies.
2. Convert any approved dashboard-only SQL changes into ordered, reviewable migrations. Do not blindly replay production SQL.
3. Complete the agreed database documentation set, including schema/ERD, frontend data contract, role/security matrix, setup guide, and backup/restore guide.
4. Generate TypeScript database types from the final schema.
5. Run a clean-install migration test and the relevant SQL/security tests.
6. Record provisioning, business workflow, and Storage test results in the QA handoff.

## Security rules

- Never commit passwords, access tokens, API secrets, Supabase service-role keys, JWT secrets, or other credentials.
- Never expose the service-role key in frontend code.
- Keep internal schemas private; do not grant broad schema access merely to make RPC calls convenient.
- Keep RLS enabled and verify tenant isolation and role-specific access.
- Use `.env.example` only with placeholders, never real secrets.

## Completion criteria

The database handoff can be marked complete only after the repository migrations reproduce the intended schema on a clean project, documentation and generated types are committed, and database/security checks pass. Application end-to-end, invitation provisioning, and Storage tests remain part of integration QA. The system must not be labelled production-ready until those tests are completed and verified.
