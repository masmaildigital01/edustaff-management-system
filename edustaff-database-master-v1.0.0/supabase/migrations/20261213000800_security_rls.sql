-- 008 RLS and least-privilege grants. All exposed public tables have RLS.
create or replace function private.current_profile_id()
returns uuid language sql stable security definer
set search_path = ''
as $$
  select p.id from public.profiles p
  where p.auth_user_id = (select auth.uid())
    and p.account_status = 'active'
  limit 1
$$;
create or replace function private.current_app_role()
returns public.app_role language sql stable security definer
set search_path = ''
as $$
  select p.role from public.profiles p
  where p.auth_user_id = (select auth.uid())
    and p.account_status = 'active'
  limit 1
$$;
create or replace function private.is_supervisor()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() = 'supervisor', false)
$$;
create or replace function private.is_admin_or_supervisor()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() in ('admin','supervisor'), false)
$$;
revoke all on function private.current_profile_id() from public, anon;
revoke all on function private.current_app_role() from public, anon;
revoke all on function private.is_supervisor() from public, anon;
revoke all on function private.is_admin_or_supervisor() from public, anon;
grant usage on schema private to authenticated, service_role;
grant execute on function private.current_profile_id() to authenticated, service_role;
grant execute on function private.current_app_role() to authenticated, service_role;
grant execute on function private.is_supervisor() to authenticated, service_role;
grant execute on function private.is_admin_or_supervisor() to authenticated, service_role;

do $$
declare t text;
begin
  foreach t in array array[
    'institutions','institution_settings','profiles','invitations','units','classes','locations',
    'schedule_templates','schedule_occurrences','task_types','tasks','assignments','agendas',
    'qr_tokens','attendance_records','correction_requests','approvals','verified_activities',
    'notifications','file_metadata','audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Authenticated can read only institution's basic identity/settings.
create policy institutions_read on public.institutions for select to authenticated
using (id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy settings_read on public.institution_settings for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy settings_manage on public.institution_settings for all to authenticated
using (private.is_supervisor()) with check (private.is_supervisor());

create policy profiles_read on public.profiles for select to authenticated
using (
  id = private.current_profile_id()
  or (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id())
      and private.is_admin_or_supervisor())
);
-- Profile/role changes are intentionally not granted directly to client roles.
-- Provisioning and role changes must use a reviewed backend workflow.
create policy units_read on public.units for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy units_manage on public.units for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy classes_read on public.classes for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy classes_manage on public.classes for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy locations_read on public.locations for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy locations_manage on public.locations for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy schedule_templates_read on public.schedule_templates for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy schedule_templates_manage on public.schedule_templates for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy occurrences_read on public.schedule_occurrences for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy occurrences_manage on public.schedule_occurrences for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy task_types_read on public.task_types for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy task_types_manage on public.task_types for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy tasks_read on public.tasks for select to authenticated
using (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id()));
create policy tasks_manage on public.tasks for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy assignments_read on public.assignments for select to authenticated
using (
  staff_profile_id = private.current_profile_id()
  or (institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id())
      and private.is_admin_or_supervisor())
);
create policy assignments_manage on public.assignments for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());
create policy agendas_read on public.agendas for select to authenticated
using (
 institution_id = (select p.institution_id from public.profiles p where p.id = private.current_profile_id())
 and (visibility = 'all' or private.is_admin_or_supervisor()
      or exists (select 1 from public.assignments a where a.staff_profile_id = private.current_profile_id()))
);
create policy agendas_manage on public.agendas for all to authenticated
using (private.is_admin_or_supervisor()) with check (private.is_admin_or_supervisor());

create policy attendance_read on public.attendance_records for select to authenticated
using (staff_profile_id = private.current_profile_id() or private.is_admin_or_supervisor());
create policy correction_read on public.correction_requests for select to authenticated
using (requested_by = private.current_profile_id() or private.is_supervisor());
create policy approvals_read on public.approvals for select to authenticated
using (private.is_supervisor());
create policy verified_activities_read on public.verified_activities for select to authenticated
using (private.is_supervisor() or exists (
  select 1 from public.assignments a where a.id = assignment_id and a.staff_profile_id = private.current_profile_id()
));
create policy notifications_read on public.notifications for select to authenticated
using (recipient_profile_id = private.current_profile_id());
create policy file_metadata_read on public.file_metadata for select to authenticated
using (owner_profile_id = private.current_profile_id() or private.is_admin_or_supervisor());
create policy audit_logs_supervisor_read on public.audit_logs for select to authenticated
using (private.is_supervisor());

-- No direct client writes for critical workflow tables. Functions own these transitions.
revoke all on public.qr_tokens, public.attendance_records, public.correction_requests,
  public.approvals, public.verified_activities, public.audit_logs from anon, authenticated;
grant insert, update, delete on public.units, public.classes, public.locations,
  public.schedule_templates, public.schedule_occurrences, public.task_types,
  public.tasks, public.assignments, public.agendas to authenticated;
grant select on public.institutions, public.institution_settings, public.profiles,
  public.units, public.classes, public.locations, public.schedule_templates,
  public.schedule_occurrences, public.task_types, public.tasks, public.assignments,
  public.agendas, public.notifications, public.file_metadata to authenticated;
grant select on public.attendance_records, public.correction_requests,
  public.approvals, public.verified_activities, public.audit_logs to authenticated;
grant select on public.invitations to authenticated;
create policy invitations_supervisor_read on public.invitations for select to authenticated
using (private.is_supervisor());
grant usage on schema compensation to authenticated;
-- No compensation table/view/function grants to authenticated or anon.
