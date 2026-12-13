-- 006 Compensation data: deliberately inaccessible to Admin and Staff.
create table compensation.rate_rules (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  task_type_id uuid not null references public.task_types(id) on delete restrict,
  rate_unit public.rate_unit not null,
  amount numeric(14,2) not null check (amount >= 0),
  effective_from date not null,
  effective_until date,
  is_active boolean not null default true,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (effective_until is null or effective_until >= effective_from)
);
create table compensation.rate_snapshots (
  id uuid primary key default gen_random_uuid(),
  rate_rule_id uuid not null references compensation.rate_rules(id) on delete restrict,
  task_type_id uuid not null references public.task_types(id) on delete restrict,
  rate_unit public.rate_unit not null,
  amount numeric(14,2) not null check (amount >= 0),
  effective_from date not null,
  effective_until date,
  snapshot_at timestamptz not null default now()
);
create table compensation.calculation_runs (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  period_start date not null,
  period_end date not null,
  status public.estimate_status not null default 'draft',
  calculated_by uuid not null references public.profiles(id) on delete restrict,
  calculated_at timestamptz not null default now(),
  unique(institution_id, period_start, period_end),
  check (period_end >= period_start)
);
create table compensation.estimate_items (
  id uuid primary key default gen_random_uuid(),
  calculation_run_id uuid not null references compensation.calculation_runs(id) on delete cascade,
  verified_activity_id uuid not null references public.verified_activities(id) on delete restrict,
  staff_profile_id uuid not null references public.profiles(id) on delete restrict,
  rate_snapshot_id uuid references compensation.rate_snapshots(id) on delete restrict,
  quantity numeric(12,3) not null check (quantity > 0),
  calculated_amount numeric(14,2) not null check (calculated_amount >= 0),
  rounding_rule text not null default 'round_half_up_0',
  created_at timestamptz not null default now(),
  unique(calculation_run_id, verified_activity_id)
);
create index rate_rules_effective_idx on compensation.rate_rules(task_type_id, effective_from, effective_until);
create index estimate_items_staff_idx on compensation.estimate_items(staff_profile_id, calculation_run_id);
-- No grants to anon, authenticated, or Admin. Privileged server-side functions only.
revoke all on all tables in schema compensation from public, anon, authenticated;
revoke all on all sequences in schema compensation from public, anon, authenticated;
