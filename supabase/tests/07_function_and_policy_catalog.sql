-- 07 Function API and RLS policy catalog checks.
-- Run as postgres after migrations 001-013.

do $$
begin
  if to_regprocedure('public.accept_invitation(uuid,uuid,text,text,text)') is null then
    raise exception 'Missing service-only invitation acceptance wrapper';
  end if;
  if has_function_privilege('anon','public.accept_invitation(uuid,uuid,text,text,text)','EXECUTE')
     or has_function_privilege('authenticated','public.accept_invitation(uuid,uuid,text,text,text)','EXECUTE') then
    raise exception 'Invitation acceptance is not restricted to service_role';
  end if;
  if not has_function_privilege('service_role','public.accept_invitation(uuid,uuid,text,text,text)','EXECUTE') then
    raise exception 'service_role cannot execute invitation acceptance wrapper';
  end if;

  if has_function_privilege('authenticated','private.issue_qr(uuid,uuid,uuid)','EXECUTE')
     or has_function_privilege('authenticated','private.claim_attendance(text,numeric,numeric,numeric)','EXECUTE')
     or has_function_privilege('authenticated','private.request_attendance_correction(uuid,text,public.attendance_status,timestamptz)','EXECUTE')
     or has_function_privilege('authenticated','private.decide_correction(uuid,public.approval_status,text)','EXECUTE')
     or has_function_privilege('authenticated','private.calculate_estimate(date,date)','EXECUTE') then
    raise exception 'Authenticated can execute a private workflow function directly';
  end if;

  if not has_function_privilege('authenticated','public.api_issue_qr(uuid,uuid,uuid)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_claim_attendance(text,numeric,numeric,numeric)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_request_attendance_correction(uuid,text,public.attendance_status,timestamptz)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_decide_correction(uuid,public.approval_status,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_calculate_estimate(date,date)','EXECUTE') then
    raise exception 'One or more authenticated API wrappers are missing EXECUTE';
  end if;

  if exists (
    select 1 from pg_policies
    where schemaname='public' and tablename in (
      'institutions','institution_settings','profiles','invitations',
      'units','classes','locations','schedule_templates','schedule_occurrences',
      'task_types','tasks','assignments','agendas','attendance_records',
      'correction_requests','approvals','verified_activities',
      'notifications','file_metadata','audit_logs'
    )
    and 'anon' = any(roles)
  ) then
    raise exception 'An application table has an anon RLS policy';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='storage' and tablename='objects'
      and policyname='private_file_read' and cmd='SELECT'
  ) then
    raise exception 'Missing private Storage read policy';
  end if;
end $$;
