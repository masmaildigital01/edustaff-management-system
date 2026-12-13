-- 005 Correction, approval and validated activities.
create table public.correction_requests (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  attendance_id uuid not null references public.attendance_records(id) on delete restrict,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null check (length(trim(reason)) between 10 and 2000),
  proposed_status public.attendance_status,
  proposed_checked_at timestamptz,
  status public.approval_status not null default 'pending',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  correction_request_id uuid not null unique references public.correction_requests(id) on delete restrict,
  decided_by uuid not null references public.profiles(id) on delete restrict,
  decision public.approval_status not null check (decision in ('approved','rejected')),
  reason text,
  decided_at timestamptz not null default now()
);
create table public.verified_activities (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  assignment_id uuid not null unique references public.assignments(id) on delete restrict,
  attendance_id uuid references public.attendance_records(id) on delete restrict,
  verified_by uuid not null references public.profiles(id) on delete restrict,
  verified_at timestamptz not null default now(),
  quantity numeric(12,3) not null default 1 check (quantity > 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  eligible_for_honor boolean not null default false,
  source_revision integer not null default 1
);
create index correction_status_idx on public.correction_requests(institution_id, status);
create index verified_activity_time_idx on public.verified_activities(institution_id, verified_at);
