# EduStaff Database Master Template v1.0.0

This directory contains the canonical fresh-install SQL migration chain and verification scripts.

## Install
Read [INSTALLATION_AND_TEST_GUIDE.md](INSTALLATION_AND_TEST_GUIDE.md). Apply migrations 001–012, in order, only to a new empty Supabase project.

## Directory
- `supabase/migrations/`: ordered schema, RLS, function, Storage, and privilege migrations.
- `supabase/tests/`: SQL smoke/security/catalog checks and manual behavioral test plans.
- `src/types/database.types.ts`: generated public-schema TypeScript types (regenerate after schema changes).

## Safety
Never run the full fresh-install chain on a populated/production database. Never commit credentials or expose Supabase service-role secrets to frontend code. The package has not yet passed a clean-install test; see the installation guide.
