# EduStaff Frontend Implementation Plan

## Goal
Build the first usable EduStaff frontend on the existing GitHub Pages site, using the SQL Master v1.0.0 database contract. Keep the workflow within free-tier services wherever practical.

## Current repository state
- Supabase migration chain: `supabase/migrations/` (13 ordered SQL files).
- SQL checks/manual test plans: `supabase/tests/` (01–07).
- Supabase CLI config: `supabase/config.toml`.
- Public database types: `src/types/database.types.ts`.
- Database contract: `docs/DATABASE_HANDOFF.md`.
- SQL status and user-reported QA: `docs/SQL_MASTER_STATUS.md` and `docs/SQL_MASTER_QA_RESULT.md`.
- The `src/` directory currently contains generated database types; application screens and frontend build configuration still need to be created.

## Recommended free-tier frontend stack
- Vite + React + TypeScript for a maintainable static frontend.
- Supabase JavaScript client for Auth, Data API, Storage, and Edge Function calls.
- GitHub Pages for static hosting.
- GitHub Actions for build and deployment.
- No backend service-role key in the frontend. Use only the Supabase publishable/anon key in public configuration.

The framework choice should be confirmed before creating the application scaffold if the product owner has a different preference.

## Required configuration
Use environment variables at build time:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (or publishable key supported by the selected Supabase project)

Provide `.env.example` with placeholders only and add local `.env* ` files (except `.env.example`) to `.gitignore`. GitHub Pages does not provide private runtime environment variables to static JavaScript; values embedded at build time are public. This is acceptable only for the Supabase URL and publishable/anon key, never secrets.

The app must use Vite's base path for the repository deployment URL:
`/edustaff-management-system/`

## Implementation sequence
1. Confirm the exact Supabase project ref to connect to (the user's newly tested project or the original database project).
2. Create the Vite/React/TypeScript scaffold and safe configuration files.
3. Implement Supabase client, Auth session persistence, login, logout, password reset, and protected routes.
4. Implement first-run invitation acceptance using the deployed `account-provisioning` Edge Function contract. Do not invoke service-only SQL RPC from the browser.
5. Implement role-aware layout for Supervisor, Admin, and Staff; all permissions must still be enforced by RLS/database.
6. Implement institution profile and core organization screens.
7. Implement schedules, tasks, assignment, agenda, and attendance QR/GPS workflows using the documented public RPC wrappers.
8. Implement correction requests and Supervisor approvals.
9. Implement compensation screens only for roles authorized by the database; Admin must not see detailed compensation.
10. Implement notifications and Storage uploads/downloads with private bucket authorization.
11. Add loading, empty, validation, success, and error states; test mobile layout.
12. Configure GitHub Actions and GitHub Pages deployment.
13. Run integrated QA for every role, institution isolation, Auth invitations, attendance, corrections, compensation visibility, and Storage.

## Database RPC entry points
Use the public wrappers listed in `docs/DATABASE_HANDOFF.md`. Never expose or call internal `private.*` functions from the browser.

## Critical implementation rules
- Do not invent column names or business behavior; use the generated types and final SQL.
- Confirm exact deployed Edge Function request/response behavior before wiring invitation UI.
- Never trust client-side role state as authorization.
- Do not put service-role credentials in repository, GitHub Actions frontend build variables, or browser code.
- Keep private Storage buckets private.
- Do not label the product production-ready until integrated QA and security review are complete.

## First decision required
Before wiring the Supabase client, confirm which Supabase project is the frontend target. The clean-install test project and the original project are separate environments and must not be mixed accidentally.
