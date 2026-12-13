-- 004 Attendance and QR. Raw QR token is never stored; only SHA-256 hash.
create table public.qr_tokens (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  assignment_id uuid not null references public.assignments(id) on delete restrict,
  occurrence_id uuid not null references public.schedule_occurrences(id) on delete restrict,
  location_id uuid not null references public.locations(id) on delete restrict,
  token_hash bytea not null unique,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  assignment_id uuid not null unique references public.assignments(id) on delete restrict,
  staff_profile_id uuid not null references public.profiles(id) on delete restrict,
  occurrence_id uuid not null references public.schedule_occurrences(id) on delete restrict,
  location_id uuid not null references public.locations(id) on delete restrict,
  checked_at timestamptz not null default now(),
  status public.attendance_status not null,
  gps_latitude numeric(9,6),
  gps_longitude numeric(9,6),
  gps_accuracy_m numeric(8,2),
  validation_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (gps_accuracy_m is null or gps_accuracy_m >= 0)
);
create index qr_tokens_expiry_idx on public.qr_tokens(expires_at) where consumed_at is null;
create index attendance_staff_time_idx on public.attendance_records(staff_profile_id, checked_at desc);
create index attendance_institution_time_idx on public.attendance_records(institution_id, checked_at desc);
