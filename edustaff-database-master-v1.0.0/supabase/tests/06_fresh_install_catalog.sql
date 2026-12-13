-- 06 Fresh-install catalog assertions. Run as postgres after migrations 001-012.
do $$
declare
  expected text[] := array[
    'institutions','profiles','invitations','institution_settings','units','classes','locations',
    'schedule_templates','schedule_occurrences','task_types','tasks','assignments',
    'agendas','qr_tokens','attendance_records','correction_requests','approvals',
    'verified_activities','notifications','file_metadata','audit_logs'
  ];
  t text;
begin
  foreach t in array expected loop
    if to_regclass('public.'||t) is null then
      raise exception 'Missing public table: %',t;
    end if;
    if not (select c.relrowsecurity from pg_class c where c.oid=to_regclass('public.'||t)) then
      raise exception 'RLS disabled: public.%',t;
    end if;
  end loop;

  if to_regclass('private.username_identities') is null then
    raise exception 'Missing private.username_identities';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid='private.username_identities'::regclass) then
    raise exception 'RLS disabled on private.username_identities';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid='compensation.rate_rules'::regclass) then
    raise exception 'RLS disabled on compensation.rate_rules';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid='compensation.rate_snapshots'::regclass) then
    raise exception 'RLS disabled on compensation.rate_snapshots';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid='compensation.calculation_runs'::regclass) then
    raise exception 'RLS disabled on compensation.calculation_runs';
  end if;
  if not (select c.relrowsecurity from pg_class c where c.oid='compensation.estimate_items'::regclass) then
    raise exception 'RLS disabled on compensation.estimate_items';
  end if;
  if to_regclass('compensation.rate_rules') is null
     or to_regclass('compensation.rate_snapshots') is null
     or to_regclass('compensation.calculation_runs') is null
     or to_regclass('compensation.estimate_items') is null then
    raise exception 'Missing compensation tables';
  end if;

  if has_schema_privilege('authenticated','compensation','USAGE')
     or has_schema_privilege('anon','compensation','USAGE') then
    raise exception 'Client role has compensation schema usage';
  end if;
  if has_table_privilege('authenticated','compensation.rate_rules','SELECT')
     or has_table_privilege('anon','compensation.rate_rules','SELECT') then
    raise exception 'Client role can read compensation tables';
  end if;
  if has_function_privilege('authenticated','private.claim_attendance(text,numeric,numeric,numeric)','EXECUTE')
     or has_function_privilege('authenticated','private.issue_qr(uuid,uuid,uuid)','EXECUTE')
     or has_function_privilege('authenticated','private.decide_correction(uuid,public.approval_status,text)','EXECUTE') then
    raise exception 'Authenticated can directly execute internal workflow functions';
  end if;
  if not has_function_privilege('authenticated','public.api_claim_attendance(text,numeric,numeric,numeric)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_issue_qr(uuid,uuid,uuid)','EXECUTE')
     or not has_function_privilege('authenticated','public.api_decide_correction(uuid,public.approval_status,text)','EXECUTE') then
    raise exception 'Authenticated API wrapper grants are missing';
  end if;
  if has_function_privilege('anon','public.api_claim_attendance(text,numeric,numeric,numeric)','EXECUTE') then
    raise exception 'Anon can execute authenticated API wrapper';
  end if;
  if has_function_privilege('anon','public.accept_invitation(uuid,uuid,text,text,text)','EXECUTE')
     or has_function_privilege('authenticated','public.accept_invitation(uuid,uuid,text,text,text)','EXECUTE') then
    raise exception 'Invitation acceptance is not service-role-only';
  end if;
  if not exists(select 1 from storage.buckets where id='institution-logos' and public)
     or not exists(select 1 from storage.buckets where id='profile-photos' and not public)
     or not exists(select 1 from storage.buckets where id='task-evidence' and not public) then
    raise exception 'Storage bucket configuration mismatch';
  end if;
end $$;
