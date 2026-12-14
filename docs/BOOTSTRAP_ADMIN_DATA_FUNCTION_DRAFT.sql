-- DRAFT ONLY — NOT A MIGRATION. DO NOT APPLY DIRECTLY.
-- Intended for a new migration generated with Supabase CLI after review.
-- Creates the first institution + invited Admin data in one database transaction.
-- Called only by bootstrap-admin Edge Function using the service_role key.

create or replace function public.bootstrap_admin_data(
  p_institution_name text,
  p_institution_slug text,
  p_auth_user_id uuid,
  p_email text,
  p_full_name text,
  p_username text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_institution_id uuid;
  v_profile_id uuid;
  v_auth_email text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'not_authorized';
  end if;

  if p_institution_name is null
     or length(trim(p_institution_name)) not between 2 and 160
     or p_institution_slug is null
     or p_institution_slug !~ '^[a-z0-9][a-z0-9-]{1,62}
     or p_full_name is null
     or length(trim(p_full_name)) not between 1 and 160
     or p_username is null
     or lower(trim(p_username)) !~ '^[a-z0-9][a-z0-9._-]{2,31}$' then
    raise exception 'invalid_bootstrap_payload';
  end if;

  select lower(u.email) into v_auth_email
  from auth.users u
  where u.id = p_auth_user_id;

  if v_auth_email is null or v_auth_email <> lower(trim(p_email)) then
    raise exception 'auth_user_mismatch';
  end if;

  -- Serialize bootstrap attempts; the singleton trigger remains defense in depth.
  perform pg_advisory_xact_lock(hashtext('edustaff:first-admin-bootstrap'));

  if exists (select 1 from public.institutions)
     or exists (select 1 from public.profiles) then
    raise exception 'bootstrap_already_completed';
  end if;

  insert into public.institutions(name, slug, timezone, currency_code)
  values (trim(p_institution_name), lower(trim(p_institution_slug)), 'Asia/Jakarta', 'IDR')
  returning id into v_institution_id;

  insert into public.institution_settings(institution_id)
  values (v_institution_id);

  insert into public.profiles(
    auth_user_id, institution_id, role, account_status,
    full_name, is_owner, estimate_visible
  )
  values (
    p_auth_user_id, v_institution_id, 'admin', 'invited',
    trim(p_full_name), false, false
  )
  returning id into v_profile_id;

  insert into private.username_identities(profile_id, username_normalized)
  values (v_profile_id, lower(trim(p_username)));

  insert into public.audit_logs(
    institution_id, actor_profile_id, action, entity_table, entity_id, metadata
  )
  values (
    v_institution_id, null, 'account.bootstrap_admin_created',
    'profiles', v_profile_id::text,
    jsonb_build_object('role', 'admin', 'account_status', 'invited')
  );

  return v_profile_id;
end;
$$;

revoke all on function public.bootstrap_admin_data(text,text,uuid,text,text,text)
from public, anon, authenticated;
grant execute on function public.bootstrap_admin_data(text,text,uuid,text,text,text)
to service_role;

     or p_auth_user_id is null
     or p_email is null
     or length(trim(p_email)) = 0
     or p_full_name is null
     or length(trim(p_full_name)) not between 1 and 160
     or p_username is null
     or lower(trim(p_username)) !~ '^[a-z0-9][a-z0-9._-]{2,31}$' then
    raise exception 'invalid_bootstrap_payload';
  end if;

  select lower(u.email) into v_auth_email
  from auth.users u
  where u.id = p_auth_user_id;

  if v_auth_email is null or v_auth_email <> lower(trim(p_email)) then
    raise exception 'auth_user_mismatch';
  end if;

  -- Serialize bootstrap attempts; the singleton trigger remains defense in depth.
  perform pg_advisory_xact_lock(hashtext('edustaff:first-admin-bootstrap'));

  if exists (select 1 from public.institutions)
     or exists (select 1 from public.profiles) then
    raise exception 'bootstrap_already_completed';
  end if;

  insert into public.institutions(name, slug, timezone, currency_code)
  values (trim(p_institution_name), lower(trim(p_institution_slug)), 'Asia/Jakarta', 'IDR')
  returning id into v_institution_id;

  insert into public.institution_settings(institution_id)
  values (v_institution_id);

  insert into public.profiles(
    auth_user_id, institution_id, role, account_status,
    full_name, is_owner, estimate_visible
  )
  values (
    p_auth_user_id, v_institution_id, 'admin', 'invited',
    trim(p_full_name), false, false
  )
  returning id into v_profile_id;

  insert into private.username_identities(profile_id, username_normalized)
  values (v_profile_id, lower(trim(p_username)));

  insert into public.audit_logs(
    institution_id, actor_profile_id, action, entity_table, entity_id, metadata
  )
  values (
    v_institution_id, null, 'account.bootstrap_admin_created',
    'profiles', v_profile_id::text,
    jsonb_build_object('role', 'admin', 'account_status', 'invited')
  );

  return v_profile_id;
end;
$$;

revoke all on function public.bootstrap_admin_data(text,text,uuid,text,text,text)
from public, anon, authenticated;
grant execute on function public.bootstrap_admin_data(text,text,uuid,text,text,text)
to service_role;
