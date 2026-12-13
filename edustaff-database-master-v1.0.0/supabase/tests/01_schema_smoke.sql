-- Run after all migrations. Expected: zero rows from missing-object checks.
do $$
declare missing text;
begin
  select string_agg(x, ', ') into missing
  from unnest(array['institutions','profiles','assignments','attendance_records',
    'verified_activities','audit_logs']) x
  where to_regclass('public.'||x) is null;
  if missing is not null then raise exception 'Missing tables: %', missing; end if;
  if not (select relrowsecurity from pg_class where oid='public.profiles'::regclass) then
    raise exception 'RLS is not enabled on profiles';
  end if;
end $$;
