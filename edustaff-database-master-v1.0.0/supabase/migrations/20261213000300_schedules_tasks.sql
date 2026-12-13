-- 003 Schedules, tasks, assignments, agenda.
create table public.schedule_templates (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  unit_id uuid references public.units(id) on delete restrict,
  title text not null,
  weekday smallint check (weekday between 0 and 6),
  starts_at time not null,
  ends_at time not null,
  effective_from date not null,
  effective_until date,
  timezone text not null default 'Asia/Jakarta',
  status public.record_status not null default 'active',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (effective_until is null or effective_until >= effective_from)
);
create table public.schedule_occurrences (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  template_id uuid references public.schedule_templates(id) on delete restrict,
  location_id uuid references public.locations(id) on delete restrict,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create table public.task_types (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  name text not null,
  honor_eligible boolean not null default false,
  status public.record_status not null default 'active',
  unique(institution_id, name)
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  task_type_id uuid references public.task_types(id) on delete restrict,
  occurrence_id uuid references public.schedule_occurrences(id) on delete restrict,
  class_id uuid references public.classes(id) on delete restrict,
  title text not null,
  description text,
  due_at timestamptz,
  status public.record_status not null default 'active',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  task_id uuid not null references public.tasks(id) on delete restrict,
  staff_profile_id uuid not null references public.profiles(id) on delete restrict,
  occurrence_id uuid references public.schedule_occurrences(id) on delete restrict,
  status public.assignment_status not null default 'assigned',
  assigned_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(task_id, staff_profile_id)
);
create table public.agendas (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  visibility text not null default 'all' check (visibility in ('all','admin_supervisor','assigned_staff')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index occurrences_time_idx on public.schedule_occurrences(institution_id, starts_at, ends_at);
create index tasks_due_idx on public.tasks(institution_id, due_at);
create index assignments_staff_idx on public.assignments(staff_profile_id, status);
create index assignments_task_idx on public.assignments(task_id);
