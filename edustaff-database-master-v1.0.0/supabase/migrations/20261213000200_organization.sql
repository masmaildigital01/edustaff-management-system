-- 002 Organization structure.
create table public.units (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  name text not null,
  description text,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  unique(institution_id, name)
);
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  unit_id uuid references public.units(id) on delete restrict,
  name text not null,
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  unique(institution_id, name)
);
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  name text not null,
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  geofence_radius_m integer check (geofence_radius_m between 20 and 2000),
  status public.record_status not null default 'active',
  created_at timestamptz not null default now(),
  unique(institution_id, name)
);
create index units_institution_idx on public.units(institution_id);
create index classes_unit_idx on public.classes(unit_id);
create index locations_institution_idx on public.locations(institution_id);
