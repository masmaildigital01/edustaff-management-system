-- 007 Notifications, file metadata and append-only audit log.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  recipient_profile_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.file_metadata (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete restrict,
  owner_profile_id uuid references public.profiles(id) on delete restrict,
  bucket_id text not null check (bucket_id in ('institution-logos','profile-photos','task-evidence')),
  object_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now()
);
create table public.audit_logs (
  id bigint generated always as identity primary key,
  institution_id uuid references public.institutions(id) on delete restrict,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_table text not null,
  entity_id text,
  request_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications(recipient_profile_id, created_at desc);
create index file_metadata_owner_idx on public.file_metadata(owner_profile_id);
create index audit_logs_institution_time_idx on public.audit_logs(institution_id, created_at desc);
-- Prevent mutation of audit history for API roles.
revoke update, delete, truncate on public.audit_logs from anon, authenticated;
