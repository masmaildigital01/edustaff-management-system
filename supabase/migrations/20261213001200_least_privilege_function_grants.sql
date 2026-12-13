-- 012 Final least-privilege function and schema ACLs.
-- Keep private and compensation unexposed to PostgREST; allow only explicit
-- function execution through the authenticated API wrappers.

-- No browser role can use the private schema directly.
revoke all on schema private from public,anon,authenticated;
grant usage on schema private to authenticated,service_role;

-- Default-deny internal tables and all compensation tables.
alter table private.username_identities enable row level security;
revoke all on private.username_identities from public,anon,authenticated;
revoke all on all tables in schema compensation from public,anon,authenticated;
revoke all on all sequences in schema compensation from public,anon,authenticated;
revoke all on schema compensation from public,anon,authenticated;

-- Private helper functions needed by RLS and trusted RPC routines.
revoke all on function private.current_profile_id() from public,anon;
revoke all on function private.current_app_role() from public,anon;
revoke all on function private.current_institution_id() from public,anon;
revoke all on function private.is_supervisor() from public,anon;
revoke all on function private.is_admin_or_supervisor() from public,anon;
grant execute on function private.current_profile_id() to authenticated,service_role;
grant execute on function private.current_app_role() to authenticated,service_role;
grant execute on function private.current_institution_id() to authenticated,service_role;
grant execute on function private.is_supervisor() to authenticated,service_role;
grant execute on function private.is_admin_or_supervisor() to authenticated,service_role;

-- Workflow functions may only be reached through their public wrappers.
revoke all on function private.issue_qr(uuid,uuid,uuid) from public,anon,authenticated;
revoke all on function private.claim_attendance(text,numeric,numeric,numeric) from public,anon,authenticated;
revoke all on function private.request_attendance_correction(uuid,text,public.attendance_status,timestamptz) from public,anon,authenticated;
revoke all on function private.decide_correction(uuid,public.approval_status,text) from public,anon,authenticated;
revoke all on function private.calculate_estimate(date,date) from public,anon,authenticated;

-- Only the provisioning backend may accept invitations.
revoke all on function private.accept_invitation(uuid,text,uuid,text,text) from public,anon,authenticated;
grant execute on function private.accept_invitation(uuid,text,uuid,text,text) to service_role;
revoke all on function public.accept_invitation(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.accept_invitation(uuid,uuid,text,text,text) to service_role;

-- Public wrappers are the only client entry points for these workflows.
revoke all on function public.api_issue_qr(uuid,uuid,uuid) from public,anon;
revoke all on function public.api_claim_attendance(text,numeric,numeric,numeric) from public,anon;
revoke all on function public.api_request_attendance_correction(uuid,text,public.attendance_status,timestamptz) from public,anon;
revoke all on function public.api_decide_correction(uuid,public.approval_status,text) from public,anon;
revoke all on function public.api_calculate_estimate(date,date) from public,anon;
grant execute on function public.api_issue_qr(uuid,uuid,uuid) to authenticated;
grant execute on function public.api_claim_attendance(text,numeric,numeric,numeric) to authenticated;
grant execute on function public.api_request_attendance_correction(uuid,text,public.attendance_status,timestamptz) to authenticated;
grant execute on function public.api_decide_correction(uuid,public.approval_status,text) to authenticated;
grant execute on function public.api_calculate_estimate(date,date) to authenticated;

-- Do not expose compensation through Data API or browser roles.
revoke usage on schema compensation from public,anon,authenticated;
