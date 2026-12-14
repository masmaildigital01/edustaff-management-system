-- DRAFT ONLY — NOT A MIGRATION. DO NOT APPLY DIRECTLY.
-- Existing Auth user bootstrap: no invite and no password reset.
-- The trusted bootstrap-existing-admin Edge Function calls this RPC
-- with the service_role key after validating the one existing Auth user.
-- Review and test on a disposable Supabase project before migration creation.

create or replace function public.bootstrap_existing_admin_data(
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
  v_auth_user_count bigint;
  v_email text;
  v_slug text;
  v_username text;
begin
  -- Only the trusted server-side service role may call this function.
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'not_authorized';
  end if;

  v_email := lower(trim(coalesce(p_email, '')));
  v_slug := lower(trim(coalesce(p_institution_slug, '')));
  v_username := lower(trim(coalesce(p_username, '')));

  if p_auth_user_id is null
     or p_institution_name is null
     or length(trim(p_institution_name)) not between 2 and 160
     or v_slug !~ '^[a-z0-9][a-z0-9-]{1,62}$'
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or p_full_name is null
     or length(trim(p_full_name)) not between 1 and 160
     or v_username !~ '^[a-z0-9][a-z0-9._-]{2,31}$' then
    raise exception 'invalid_bootstrap_payload';
  end if;

  -- Serialize attempts and verify the exact pre-existing Auth account.
  perform pg_advisory_xact_lock(hashtext('edustaff:first-admin-bootstrap'));

  select count(*) into v_auth_user_count
  from auth.users u
  where u.deleted_at is null;

  select lower(u.email) into v_auth_email
  from auth.users u
  where u.id = p_auth_user_id
    and u.deleted_at is null
    and u.email_confirmed_at is not null
    and coalesce(u.encrypted_password, '') <> '';

  if v_auth_user_count <> 1
     or v_auth_email is null
     or v_auth_email <> v_email then
    raise exception 'existing_auth_user_not_eligible';
  end if;

  if exists (select 1 from public.institutions)
     or exists (select 1 from public.profiles) then
    raise exception 'bootstrap_already_completed';
  end if;

  insert into public.institutions(name, slug, timezone, currency_code)
  values (trim(p_institution_name), v_slug, 'Asia/Jakarta', 'IDR')
  returning id into v_institution_id;

  insert into public.institution_settings(institution_id)
  values (v_institution_id);

  -- The user has already set a password and confirmed their email.
  -- Therefore the initial Admin profile can be active immediately.
  insert into public.profiles(
    auth_user_id,
    institution_id,
    role,
    account_status,
    full_name,
    is_owner,
    estimate_visible
  )
  values (
    p_auth_user_id,
    v_institution_id,
    'admin',
    'active',
    trim(p_full_name),
    false,
    false
  )
  returning id into v_profile_id;

  insert into private.username_identities(profile_id, username_normalized)
  values (v_profile_id, v_username);

  insert into public.audit_logs(
    institution_id,
    actor_profile_id,
    action,
    entity_table,
    entity_id,
    metadata
  )
  values (
    v_institution_id,
    null,
    'account.bootstrap_existing_admin_attached',
    'profiles',
    v_profile_id::text,
    jsonb_build_object(
      'role', 'admin',
      'account_status', 'active',
      'auth_user_id', p_auth_user_id,
      'email', v_email,
      'username', v_username
    )
  );

  return v_profile_id;
end;
$$;

-- Explicit least-privilege ACL: service_role only.
revoke all on function public.bootstrap_existing_admin_data(text,text,uuid,text,text,text)
from public, anon, authenticated;

grant execute on function public.bootstrap_existing_admin_data(text,text,uuid,text,text,text)
to service_role;
