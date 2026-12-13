-- 010 Final RLS policy alignment and tenant-safe Storage policies.
-- Fresh-install migration. Replaces the earlier broad policies from 008
-- with the verified least-privilege policy set used by the active database.

create or replace function private.current_institution_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select p.institution_id
  from public.profiles p
  where p.auth_user_id = (select auth.uid())
    and p.account_status = 'active'
  limit 1
$$;

revoke all on function private.current_institution_id() from public, anon;
grant execute on function private.current_institution_id() to authenticated, service_role;

-- Remove only application policies, then recreate the canonical policy set.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any(array[
        'institutions','institution_settings','profiles','invitations',
        'units','classes','locations','schedule_templates','schedule_occurrences',
        'task_types','tasks','assignments','agendas','attendance_records',
        'correction_requests','approvals','verified_activities',
        'notifications','file_metadata','audit_logs'
      ])
  loop
    execute format('drop policy %I on %I.%I',r.policyname,r.schemaname,r.tablename);
  end loop;
end $$;

create policy institutions_read on public.institutions
for select to authenticated
using (id = (select private.current_institution_id()));

create policy settings_read on public.institution_settings
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy settings_insert on public.institution_settings
for insert to authenticated
with check (
  institution_id = (select private.current_institution_id())
  and (select private.is_supervisor())
);
create policy settings_update on public.institution_settings
for update to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (select private.is_supervisor())
)
with check (
  institution_id = (select private.current_institution_id())
  and (select private.is_supervisor())
);
create policy settings_delete on public.institution_settings
for delete to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (select private.is_supervisor())
);

create policy profiles_read on public.profiles
for select to authenticated
using (
  id = (select private.current_profile_id())
  or (
    institution_id = (select private.current_institution_id())
    and (select private.is_admin_or_supervisor())
  )
);

create policy invitations_supervisor_read on public.invitations
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (select private.is_supervisor())
);

-- Organization and operational master data.
create policy units_read on public.units
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy units_insert on public.units
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy units_update on public.units
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy units_delete on public.units
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy classes_read on public.classes
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy classes_insert on public.classes
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy classes_update on public.classes
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy classes_delete on public.classes
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy locations_read on public.locations
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy locations_insert on public.locations
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy locations_update on public.locations
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy locations_delete on public.locations
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy schedule_templates_read on public.schedule_templates
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy schedule_templates_insert on public.schedule_templates
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy schedule_templates_update on public.schedule_templates
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy schedule_templates_delete on public.schedule_templates
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy occurrences_read on public.schedule_occurrences
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy occurrences_insert on public.schedule_occurrences
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy occurrences_update on public.schedule_occurrences
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy occurrences_delete on public.schedule_occurrences
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy task_types_read on public.task_types
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy task_types_insert on public.task_types
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy task_types_update on public.task_types
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy task_types_delete on public.task_types
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy tasks_read on public.tasks
for select to authenticated
using (institution_id = (select private.current_institution_id()));
create policy tasks_insert on public.tasks
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy tasks_update on public.tasks
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy tasks_delete on public.tasks
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy assignments_read on public.assignments
for select to authenticated
using (
  staff_profile_id = (select private.current_profile_id())
  or (
    institution_id = (select private.current_institution_id())
    and (select private.is_admin_or_supervisor())
  )
);
create policy assignments_insert on public.assignments
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy assignments_update on public.assignments
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy assignments_delete on public.assignments
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

create policy agendas_read on public.agendas
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (
    visibility = 'all'
    or (select private.is_admin_or_supervisor())
    or exists (
      select 1 from public.assignments a
      where a.staff_profile_id = (select private.current_profile_id())
    )
  )
);
create policy agendas_insert on public.agendas
for insert to authenticated
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy agendas_update on public.agendas
for update to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()))
with check (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));
create policy agendas_delete on public.agendas
for delete to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_admin_or_supervisor()));

-- Workflow records are read-only to clients; writes are RPC-controlled.
create policy attendance_read on public.attendance_records
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (
    staff_profile_id = (select private.current_profile_id())
    or (select private.is_admin_or_supervisor())
  )
);
create policy correction_read on public.correction_requests
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (
    requested_by = (select private.current_profile_id())
    or (select private.is_supervisor())
  )
);
create policy approvals_read on public.approvals
for select to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_supervisor()));
create policy verified_activities_read on public.verified_activities
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (
    (select private.is_supervisor())
    or exists (
      select 1 from public.assignments a
      where a.id = verified_activities.assignment_id
        and a.institution_id = (select private.current_institution_id())
        and a.staff_profile_id = (select private.current_profile_id())
    )
  )
);
create policy notifications_read on public.notifications
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and recipient_profile_id = (select private.current_profile_id())
);
create policy file_metadata_read on public.file_metadata
for select to authenticated
using (
  institution_id = (select private.current_institution_id())
  and (
    owner_profile_id = (select private.current_profile_id())
    or (select private.is_admin_or_supervisor())
  )
);
create policy audit_logs_supervisor_read on public.audit_logs
for select to authenticated
using (institution_id = (select private.current_institution_id()) and (select private.is_supervisor()));

-- Storage path: <institution_uuid>/<profile_uuid>/<filename>.
drop policy if exists logo_read_public on storage.objects;
drop policy if exists logo_write_supervisor on storage.objects;
drop policy if exists private_file_read on storage.objects;
drop policy if exists private_file_insert on storage.objects;

create policy logo_read_public on storage.objects
for select to public
using (bucket_id = 'institution-logos');

create policy logo_write_supervisor on storage.objects
for insert to authenticated
with check (
  bucket_id = 'institution-logos'
  and (storage.foldername(name))[1] = (select private.current_institution_id())::text
  and (select private.is_supervisor())
);

create policy private_file_read on storage.objects
for select to authenticated
using (
  bucket_id in ('profile-photos','task-evidence')
  and (storage.foldername(name))[1] = (select private.current_institution_id())::text
  and (
    (storage.foldername(name))[2] = (select private.current_profile_id())::text
    or (select private.is_admin_or_supervisor())
  )
);

create policy private_file_insert on storage.objects
for insert to authenticated
with check (
  bucket_id in ('profile-photos','task-evidence')
  and (storage.foldername(name))[1] = (select private.current_institution_id())::text
  and (storage.foldername(name))[2] = (select private.current_profile_id())::text
);

-- Private and compensation tables are intentionally default-deny.
alter table private.username_identities enable row level security;
revoke all on private.username_identities from public, anon, authenticated;
alter table compensation.rate_rules enable row level security;
alter table compensation.rate_snapshots enable row level security;
alter table compensation.calculation_runs enable row level security;
alter table compensation.estimate_items enable row level security;
revoke all on all tables in schema compensation from public, anon, authenticated;
revoke all on all sequences in schema compensation from public, anon, authenticated;
revoke all on schema compensation from public, anon, authenticated;
