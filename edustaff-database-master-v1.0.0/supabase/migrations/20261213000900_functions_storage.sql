-- 009 Controlled workflow functions and Storage buckets.
-- QR minting and claim are server-side only; raw token returned once to trusted issuer.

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
  v_inst uuid;
  v_token text;
  v_ttl integer;
begin
  v_profile := private.current_profile_id();

  if v_profile is null or not private.is_supervisor() then
    raise exception 'not_authorized';
  end if;

  select a.institution_id into v_inst
  from public.assignments a
  where a.id = p_assignment_id
    and a.status in ('assigned','accepted');

  if v_inst is null then
    raise exception 'invalid_assignment';
  end if;

  select s.qr_ttl_seconds into v_ttl
  from public.institution_settings s
  where s.institution_id = v_inst;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.qr_tokens(
    institution_id, assignment_id, occurrence_id,
    location_id, token_hash, expires_at
  )
  values (
    v_inst, p_assignment_id, p_occurrence_id,
    p_location_id, extensions.digest(v_token, 'sha256'),
    now() + make_interval(secs => coalesce(v_ttl,45))
  );

  insert into public.audit_logs(
    institution_id, actor_profile_id, action,
    entity_table, entity_id
  )
  values (
    v_inst, v_profile, 'qr.issue',
    'qr_tokens', p_assignment_id::text
  );

  return v_token;
end;
$$;

revoke all on function private.issue_qr(uuid,uuid,uuid)
from public, anon, authenticated;

-- Trusted Edge Function invokes with service_role; never expose this key to browser.
grant execute on function private.issue_qr(uuid,uuid,uuid)
to service_role;


create or replace function private.claim_attendance(
  p_token text,
  p_lat numeric,
  p_lon numeric,
  p_accuracy numeric
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_qr public.qr_tokens%rowtype;
  v_assignment public.assignments%rowtype;
  v_occ public.schedule_occurrences%rowtype;
  v_loc public.locations%rowtype;
  v_settings public.institution_settings%rowtype;
  v_distance numeric;
  v_status public.attendance_status;
  v_id uuid;
begin
  v_profile := private.current_profile_id();

  if v_profile is null then
    raise exception 'not_authenticated';
  end if;

  if p_token is null or length(p_token) <> 64 then
    raise exception 'invalid_token';
  end if;

  if p_lat is null or p_lon is null
     or p_accuracy is null or p_accuracy < 0 then
    raise exception 'invalid_location';
  end if;

  select * into v_qr
  from public.qr_tokens
  where token_hash = extensions.digest(p_token, 'sha256')
  for update;

  if not found
     or v_qr.consumed_at is not null
     or v_qr.expires_at <= now() then
    raise exception 'token_invalid_expired_or_used';
  end if;

  select * into v_assignment
  from public.assignments
  where id = v_qr.assignment_id
    and staff_profile_id = v_profile
    and status in ('assigned','accepted')
    and (occurrence_id is null or occurrence_id = v_qr.occurrence_id)
  for update;

  if not found then
    raise exception 'assignment_not_owned';
  end if;

  select * into v_occ
  from public.schedule_occurrences
  where id = v_qr.occurrence_id
    and institution_id = v_qr.institution_id;

  if not found
     or now() < v_occ.starts_at - interval '30 minutes'
     or now() > v_occ.ends_at + interval '30 minutes' then
    raise exception 'outside_attendance_window';
  end if;

  select * into v_loc
  from public.locations
  where id = v_qr.location_id
    and institution_id = v_qr.institution_id
    and status = 'active';

  if not found then
    raise exception 'invalid_location';
  end if;

  select * into v_settings
  from public.institution_settings
  where institution_id = v_qr.institution_id;

  if not found
     or p_accuracy > coalesce(v_settings.min_gps_accuracy_m,50) then
    raise exception 'gps_accuracy_too_low';
  end if;

  v_distance := 6371000 * 2 * asin(sqrt(
    power(sin(radians((v_loc.latitude-p_lat)/2)),2) +
    cos(radians(p_lat))*cos(radians(v_loc.latitude))*
    power(sin(radians((v_loc.longitude-p_lon)/2)),2)
  ));

  if v_distance > coalesce(
    v_loc.geofence_radius_m,
    v_settings.geofence_radius_m,
    150
  ) then
    raise exception 'outside_geofence';
  end if;

  if exists(
    select 1
    from public.attendance_records ar
    where ar.assignment_id = v_assignment.id
  ) then
    raise exception 'attendance_already_exists';
  end if;

  v_status := case
    when now() > v_occ.starts_at
      + make_interval(mins => coalesce(v_settings.late_grace_minutes,0))
    then 'late'::public.attendance_status
    else 'present'::public.attendance_status
  end;

  update public.qr_tokens
  set consumed_at = now()
  where id = v_qr.id
    and consumed_at is null;

  if not found then
    raise exception 'token_race_lost';
  end if;

  insert into public.attendance_records(
    institution_id, assignment_id, staff_profile_id,
    occurrence_id, location_id, checked_at, status,
    gps_latitude, gps_longitude, gps_accuracy_m,
    validation_metadata
  )
  values(
    v_qr.institution_id, v_assignment.id, v_profile,
    v_occ.id, v_loc.id, now(), v_status,
    p_lat, p_lon, p_accuracy,
    jsonb_build_object(
      'distance_m',round(v_distance,1),
      'validator','server'
    )
  )
  returning id into v_id;

  insert into public.audit_logs(
    institution_id, actor_profile_id, action,
    entity_table, entity_id, metadata
  )
  values(
    v_qr.institution_id, v_profile,
    'attendance.claim', 'attendance_records',
    v_id::text, jsonb_build_object('status',v_status)
  );

  return v_id;
end;
$$;

revoke all on function private.claim_attendance(text,numeric,numeric,numeric)
from public, anon;

grant execute on function private.claim_attendance(text,numeric,numeric,numeric)
to authenticated;


create or replace function private.request_attendance_correction(
  p_attendance_id uuid,
  p_reason text,
  p_status public.attendance_status,
  p_checked_at timestamptz
) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_inst uuid;
  v_id uuid;
begin
  v_profile := private.current_profile_id();

  select institution_id into v_inst
  from public.attendance_records
  where id = p_attendance_id
    and staff_profile_id = v_profile;

  if v_inst is null then
    raise exception 'attendance_not_owned';
  end if;

  insert into public.correction_requests(
    institution_id, attendance_id, requested_by,
    reason, proposed_status, proposed_checked_at
  )
  values(
    v_inst, p_attendance_id, v_profile,
    p_reason, p_status, p_checked_at
  )
  returning id into v_id;

  insert into public.audit_logs(
    institution_id, actor_profile_id, action,
    entity_table, entity_id
  )
  values(
    v_inst, v_profile,
    'attendance.correction_requested',
    'correction_requests', v_id::text
  );

  return v_id;
end;
$$;

revoke all on function private.request_attendance_correction(uuid,text,public.attendance_status,timestamptz)
from public, anon;

grant execute on function private.request_attendance_correction(uuid,text,public.attendance_status,timestamptz)
to authenticated;


-- Supervisor-only compensation calculator; never grants Admin access to compensation schema.

create or replace function private.calculate_estimate(
  p_start date,
  p_end date
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_inst uuid;
  v_run uuid;
  r record;
  v_snapshot uuid;
  v_amount numeric(14,2);
begin
  v_profile := private.current_profile_id();

  if v_profile is null or not private.is_supervisor() then
    raise exception 'not_authorized';
  end if;

  select institution_id into v_inst
  from public.profiles
  where id = v_profile;

  if p_end < p_start then
    raise exception 'invalid_period';
  end if;

  insert into compensation.calculation_runs(
    institution_id, period_start, period_end, calculated_by
  )
  values(v_inst, p_start, p_end, v_profile)
  on conflict(institution_id,period_start,period_end)
  do update set
    calculated_at = now(),
    calculated_by = excluded.calculated_by
  returning id into v_run;

  delete from compensation.estimate_items
  where calculation_run_id = v_run;

  for r in
    select
      va.*,
      tt.id as type_id,
      rr.id as rule_id,
      rr.rate_unit,
      rr.amount,
      rr.effective_from,
      rr.effective_until
    from public.verified_activities va
    join public.assignments a on a.id = va.assignment_id
    join public.tasks t on t.id = a.task_id
    join public.task_types tt on tt.id = t.task_type_id
    join compensation.rate_rules rr
      on rr.task_type_id = tt.id
      and rr.institution_id = v_inst
      and rr.is_active
      and rr.effective_from <=
        (va.verified_at at time zone 'Asia/Jakarta')::date
      and (
        rr.effective_until is null
        or rr.effective_until >=
          (va.verified_at at time zone 'Asia/Jakarta')::date
      )
    where va.institution_id = v_inst
      and va.eligible_for_honor
      and (va.verified_at at time zone 'Asia/Jakarta')::date
        between p_start and p_end
    order by va.id, rr.effective_from desc
  loop
    insert into compensation.rate_snapshots(
      rate_rule_id, task_type_id, rate_unit,
      amount, effective_from, effective_until
    )
    values(
      r.rule_id, r.type_id, r.rate_unit,
      r.amount, r.effective_from, r.effective_until
    )
    returning id into v_snapshot;

    v_amount := case r.rate_unit
      when 'per_hour' then
        round(r.amount * coalesce(r.duration_minutes,0) / 60 * r.quantity,0)
      when 'fixed' then
        round(r.amount,0)
      else
        round(r.amount * r.quantity,0)
    end;

    insert into compensation.estimate_items(
      calculation_run_id, verified_activity_id,
      staff_profile_id, rate_snapshot_id,
      quantity, calculated_amount
    )
    values(
      v_run,
      r.id,
      (
        select staff_profile_id
        from public.assignments
        where id = r.assignment_id
      ),
      v_snapshot,
      r.quantity,
      v_amount
    )
    on conflict(calculation_run_id,verified_activity_id)
    do nothing;
  end loop;

  insert into public.audit_logs(
    institution_id, actor_profile_id, action,
    entity_table, entity_id
  )
  values(
    v_inst, v_profile, 'compensation.calculate',
    'calculation_runs', v_run::text
  );

  return v_run;
end;
$$;

revoke all on function private.calculate_estimate(date,date)
from public, anon;

grant execute on function private.calculate_estimate(date,date)
to authenticated;


-- Approval workflow: approved correction updates attendance and audit atomically.

create or replace function private.decide_correction(
  p_request_id uuid,
  p_decision public.approval_status,
  p_reason text default null
)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_profile uuid;
  v_req public.correction_requests%rowtype;
begin
  v_profile := private.current_profile_id();

  if v_profile is null or not private.is_supervisor() then
    raise exception 'not_authorized';
  end if;

  if p_decision not in ('approved','rejected') then
    raise exception 'invalid_decision';
  end if;

  select * into v_req
  from public.correction_requests
  where id = p_request_id
    and status = 'pending'
  for update;

  if not found then
    raise exception 'request_not_pending';
  end if;

  update public.correction_requests
  set status = p_decision,
      resolved_at = now()
  where id = p_request_id;

  insert into public.approvals(
    institution_id, correction_request_id,
    decided_by, decision, reason
  )
  values(
    v_req.institution_id, p_request_id,
    v_profile, p_decision, p_reason
  );

  if p_decision = 'approved' then
    update public.attendance_records
    set status = coalesce(v_req.proposed_status,status),
        checked_at = coalesce(v_req.proposed_checked_at,checked_at)
    where id = v_req.attendance_id;
  end if;

  insert into public.audit_logs(
    institution_id, actor_profile_id, action,
    entity_table, entity_id
  )
  values(
    v_req.institution_id, v_profile,
    'attendance.correction_decided',
    'correction_requests', p_request_id::text
  );
end;
$$;

revoke all on function private.decide_correction(uuid,public.approval_status,text)
from public, anon;

grant execute on function private.decide_correction(uuid,public.approval_status,text)
to authenticated;


-- Storage buckets: logos public; profile photos and evidence private.

insert into storage.buckets(
  id, name, public, file_size_limit, allowed_mime_types
)
values
  (
    'institution-logos',
    'institution-logos',
    true,
    2097152,
    array['image/png','image/jpeg','image/webp','image/svg+xml']
  ),
  (
    'profile-photos',
    'profile-photos',
    false,
    5242880,
    array['image/png','image/jpeg','image/webp']
  ),
  (
    'task-evidence',
    'task-evidence',
    false,
    10485760,
    array['image/png','image/jpeg','image/webp','application/pdf']
  )
on conflict(id) do nothing;


-- Object path convention: <institution_uuid>/<profile_uuid>/<filename>

create policy logo_read_public
on storage.objects
for select
to public
using (bucket_id = 'institution-logos');

create policy private_file_read
on storage.objects
for select
to authenticated
using (
  bucket_id in ('profile-photos','task-evidence')
  and (storage.foldername(name))[1] = (
    select p.institution_id::text
    from public.profiles p
    where p.id = private.current_profile_id()
  )
  and (
    (storage.foldername(name))[2] = private.current_profile_id()::text
    or private.is_admin_or_supervisor()
  )
);

create policy private_file_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('profile-photos','task-evidence')
  and (storage.foldername(name))[1] = (
    select p.institution_id::text
    from public.profiles p
    where p.id = private.current_profile_id()
  )
  and (storage.foldername(name))[2] = private.current_profile_id()::text
);

create policy logo_write_supervisor
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'institution-logos'
  and private.is_supervisor()
);
