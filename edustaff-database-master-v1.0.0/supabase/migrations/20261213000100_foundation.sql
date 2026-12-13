-- EduStaff Database Master Template v1.0.0
-- 001 Foundation: schemas, enums, institution, profile, identity and invitations.
-- Apply only to a fresh Supabase project. Never put credentials in migrations.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

create schema if not exists private;
create schema if not exists compensation;

revoke all on schema private from public, anon, authenticated;
revoke all on schema compensation from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant usage on schema compensation to authenticated;

create type public.app_role as enum ('admin', 'supervisor', 'staff');
create type public.account_status as enum ('invited', 'active', 'suspended', 'disabled');
create type public.record_status as enum ('draft', 'active', 'cancelled', 'archived');
create type public.attendance_status as enum ('present', 'late', 'excused', 'rejected');
create type public.approval_status as enum ('pending', 'approved', 'rejected', 'cancelled');
create type public.assignment_status as enum ('assigned', 'accepted', 'completed', 'cancelled');
create type public.rate_unit as enum ('per_activity', 'per_hour', 'per_session', 'fixed');
create type public.estimate_status as enum ('draft', 'reviewed', 'void');

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  timezone text not null default 'Asia/Jakarta',
  currency_code char(3) not null default 'IDR',
  logo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Exactly one institution per Supabase project: enforce singleton row.
create function private.enforce_single_institution()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.institutions i where i.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)) then
    raise exception 'This Supabase project supports one institution only';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_single_institution() from public, anon, authenticated;
create trigger institutions_singleton before insert or update on public.institutions
for each row execute function private.enforce_single_institution();

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  institution_id uuid not null references public.institutions(id) on delete restrict,
  role public.app_role not null,
  account_status public.account_status not null default 'invited',
  full_name text not null check (length(trim(full_name)) between 1 and 160),
  phone text,
  avatar_path text,
  is_owner boolean not null default false,
  estimate_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  disabled_at timestamptz,
  constraint owner_must_be_supervisor check (not is_owner or role = 'supervisor')
);
create unique index profiles_one_owner_per_project on public.profiles(is_owner) where is_owner;

create table private.username_identities (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  username_normalized text not null unique
    check (username_normalized ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  created_at timestamptz not null default now()
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  invited_by uuid not null references public.profiles(id) on delete restrict,
  email extensions.citext not null,
  intended_role public.app_role not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);

create table public.institution_settings (
  institution_id uuid primary key references public.institutions(id) on delete cascade,
  qr_ttl_seconds integer not null default 45 check (qr_ttl_seconds between 15 and 180),
  geofence_radius_m integer not null default 150 check (geofence_radius_m between 20 and 2000),
  min_gps_accuracy_m integer not null default 50 check (min_gps_accuracy_m between 5 and 500),
  late_grace_minutes integer not null default 0 check (late_grace_minutes between 0 and 240),
  allow_staff_estimate boolean not null default false,
  retention_days integer not null default 2555 check (retention_days between 365 and 36500),
  updated_at timestamptz not null default now()
);

create index profiles_institution_role_idx on public.profiles(institution_id, role);
create index invitations_expiry_idx on public.invitations(expires_at) where accepted_at is null and revoked_at is null;
