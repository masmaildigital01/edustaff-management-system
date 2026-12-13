-- 011 Authenticated API wrappers, secure invitation acceptance and tenant guards.
-- These wrappers keep private/compensation schemas unexposed while allowing
-- authenticated users to invoke narrowly-scoped workflows through public RPC.

create or replace function private.issue_qr(
  p_assignment_id uuid,
  p_occurrence_id uuid,
  p_location_id uuid
) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_actor_inst uuid;
  v_inst uuid;
  v_assignment_occurrence uuid;
  v_token text;
  v_ttl integer;
begin
  v_profile := private.current_profile_id();
  v_actor_inst := private.current_institution_id();
  if v_profile is null or v_actor_inst is null or not private.is_supervisor() then
    raise exception 'not_authorized';
  end if;

  select a.institution_id, a.occurrence_id
    into v_inst, v_assignment_occurrence
  from public.assignments a
  where a.id = p_assignment_id
    and a.status in ('assigned','accepted');

  if not found or v_inst is null or v_inst <> v_actor_inst then
    raise exception 'invalid_assignment';
  end if;
  if p_occurrence_id is null or p_location_id is null then
    raise exception 'occurrence_and_location_required';
  end if;
  if v_assignment_occurrence is not null and v_assignment_occurrence <> p_occurrence_id then
    raise exception 'occurrence_mismatch';
  end if;

  perform 1 from public.schedule_occurrences
  where id = p_occurrence_id and institution_id = v_actor_inst;
  if not found then raise exception 'invalid_occurrence'; end if;

  perform 1 from public.locations
  where id = p_location_id and institution_id = v_actor_inst and status = 'active';
  if not found then raise exception 'invalid_location'; end if;

  select s.qr_ttl_seconds into v_ttl
  from public.institution_settings s where s.institution_id = v_actor_inst;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.qr_tokens(
    institution_id, assignment_id, occurrence_id, location_id, token_hash, expires_at
  ) values (
    v_actor_inst, p_assignment_id, p_occurrence_id, p_location_id,
    extensions.digest(v_token, 'sha256'),
    now() + make_interval(secs => coalesce(v_ttl,45))
  );

  insert into public.audit_logs(
    institution_id, actor_profile_id, action, entity_table, entity_id
  ) values (
    v_actor_inst, v_profile, 'qr.issue', 'qr_tokens', p_assignment_id::text
  );
  return v_token;
end;
$$;
revoke all on function private.issue_qr(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function private.issue_qr(uuid,uuid,uuid) to postgres;

-- Correct a request only inside the caller's institution.
create or replace function private.decide_correction(
  p_request_id uuid,
  p_decision public.approval_status,
  p_reason text default null
) returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_inst uuid;
  v_req public.correction_requests%rowtype;
begin
  v_profile := private.current_profile_id();
  v_inst := private.current_institution_id();

  if v_profile is null or v_inst is null or not private.is_supervisor() then
    raise exception 'not_authorized';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'invalid_decision';
  end if;

  select * into v_req
  from public.correction_requests
  where id = p_request_id
    and institution_id = v_inst
    and status = 'pending'
  for update;

  if not found then raise exception 'request_not_pending_or_not_in_institution'; end if;

  update public.correction_requests
  set status = p_decision, resolved_at = now()
  where id = p_request_id and institution_id = v_inst;

  insert into public.approvals(
    institution_id, correction_request_id, decided_by, decision, reason
  ) values (
    v_inst, p_request_id, v_profile, p_decision, p_reason
  );

  if p_decision = 'approved' then
    update public.attendance_records
    set status = coalesce(v_req.proposed_status,status),
        checked_at = coalesce(v_req.proposed_checked_at,checked_at)
    where id = v_req.attendance_id and institution_id = v_inst;
  end if;

  insert into public.audit_logs(
    institution_id, actor_profile_id, action, entity_table, entity_id
  ) values (
    v_inst, v_profile, 'attendance.correction_decided',
    'correction_requests', p_request_id::text
  );
end;
$$;
revoke all on function private.decide_correction(uuid,public.approval_status,text) from public, anon;
grant execute on function private.decide_correction(uuid,public.approval_status,text) to authenticated;

-- Service-role-only invitation acceptance. Raw token is checked against the
-- SHA-256 hash; the recipient must be a confirmed Auth user matching the invite.
create or replace function private.accept_invitation(
  p_invitation_id uuid,
  p_token text,
  p_auth_user_id uuid,
  p_full_name text,
  p_username text
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_inv public.invitations%rowtype;
  v_auth auth.users%rowtype;
  v_profile_id uuid;
  v_username text;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'not_authorized';
  end if;
  if p_token is null or length(p_token) < 40 or length(p_token) > 200 then
    raise exception 'invalid_token';
  end if;
  if p_full_name is null or length(trim(p_full_name)) < 1 or length(trim(p_full_name)) > 160 then
    raise exception 'invalid_full_name';
  end if;

  v_username := lower(trim(p_username));
  if v_username !~ '^[a-z0-9][a-z0-9._-]{2,31}$' then
    raise exception 'invalid_username';
  end if;

  select * into v_auth from auth.users where id = p_auth_user_id;
  if not found or v_auth.email_confirmed_at is null then
    raise exception 'email_not_verified';
  end if;

  select * into v_inv
  from public.invitations
  where id = p_invitation_id
  for update;

  if not found
     or v_inv.accepted_at is not null
     or v_inv.revoked_at is not null
     or v_inv.expires_at <= now()
     or v_inv.token_hash <> encode(extensions.digest(p_token,'sha256'),'hex')
     or lower(v_inv.email::text) <> lower(coalesce(v_auth.email,'')) then
    raise exception 'invitation_invalid_expired_or_used';
  end if;

  if exists(select 1 from public.profiles where auth_user_id=p_auth_user_id) then
    raise exception 'profile_already_exists';
  end if;

  insert into public.profiles(
    auth_user_id,institution_id,role,account_status,full_name,is_owner,estimate_visible
  ) values (
    p_auth_user_id,v_inv.institution_id,v_inv.intended_role,'active',trim(p_full_name),false,false
  ) returning id into v_profile_id;

  insert into private.username_identities(profile_id,username_normalized)
  values(v_profile_id,v_username);

  update public.invitations set accepted_at=now() where id=p_invitation_id;

  insert into public.audit_logs(
    institution_id,actor_profile_id,action,entity_table,entity_id,metadata
  ) values (
    v_inv.institution_id,v_profile_id,'account.invitation_accepted',
    'profiles',v_profile_id::text,
    jsonb_build_object('invitation_id',p_invitation_id,'role',v_inv.intended_role)
  );
  return v_profile_id;
end;
$$;
revoke all on function private.accept_invitation(uuid,text,uuid,text,text) from public,anon,authenticated;
grant execute on function private.accept_invitation(uuid,text,uuid,text,text) to service_role;

create or replace function public.accept_invitation(
  p_invitation_id uuid,
  p_auth_user_id uuid,
  p_full_name text,
  p_username text,
  p_token text
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'not_authorized';
  end if;
  return private.accept_invitation(
    p_invitation_id,p_token,p_auth_user_id,p_full_name,p_username
  );
end;
$$;
revoke all on function public.accept_invitation(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.accept_invitation(uuid,uuid,text,text,text) to service_role;

-- Public RPC facade: authenticated JWT is mandatory; role/tenant checks remain
-- inside the private SECURITY DEFINER implementation.
create or replace function public.api_issue_qr(
  p_assignment_id uuid,p_occurrence_id uuid,p_location_id uuid
) returns text language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'not_authenticated';
  end if;
  return private.issue_qr(p_assignment_id,p_occurrence_id,p_location_id);
end;
$$;

create or replace function public.api_claim_attendance(
  p_token text,p_lat numeric,p_lon numeric,p_accuracy numeric
) returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'not_authenticated';
  end if;
  return private.claim_attendance(p_token,p_lat,p_lon,p_accuracy);
end;
$$;

create or replace function public.api_request_attendance_correction(
  p_attendance_id uuid,p_reason text,p_status public.attendance_status,p_checked_at timestamptz
) returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'not_authenticated';
  end if;
  return private.request_attendance_correction(p_attendance_id,p_reason,p_status,p_checked_at);
end;
$$;

create or replace function public.api_decide_correction(
  p_request_id uuid,p_decision public.approval_status,p_reason text default null
) returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'not_authenticated';
  end if;
  perform private.decide_correction(p_request_id,p_decision,p_reason);
end;
$$;

create or replace function public.api_calculate_estimate(p_start date,p_end date)
returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or coalesce((auth.jwt()->>'is_anonymous')::boolean,false) then
    raise exception 'not_authenticated';
  end if;
  return private.calculate_estimate(p_start,p_end);
end;
$$;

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

-- Never grant client roles access to private username data or compensation data.
revoke all on schema private from public,anon,authenticated;
grant usage on schema private to authenticated,service_role;
grant execute on function private.current_profile_id() to authenticated,service_role;
grant execute on function private.current_app_role() to authenticated,service_role;
grant execute on function private.current_institution_id() to authenticated,service_role;
grant execute on function private.is_supervisor() to authenticated,service_role;
grant execute on function private.is_admin_or_supervisor() to authenticated,service_role;

revoke all on schema compensation from public,anon,authenticated;
revoke all on all tables in schema compensation from public,anon,authenticated;
revoke all on all sequences in schema compensation from public,anon,authenticated;
