-- Catalog-level checks. Execute as postgres after migrations.
do $$
begin
  if has_table_privilege('authenticated','compensation.rate_rules','SELECT') then
    raise exception 'FAIL: authenticated can SELECT compensation.rate_rules';
  end if;
  if has_table_privilege('authenticated','compensation.estimate_items','SELECT') then
    raise exception 'FAIL: authenticated can SELECT compensation.estimate_items';
  end if;
  if has_function_privilege('anon','private.calculate_estimate(date,date)','EXECUTE') then
    raise exception 'FAIL: anon can execute calculate_estimate';
  end if;
  if not (select relrowsecurity from pg_class where oid='public.attendance_records'::regclass) then
    raise exception 'FAIL: attendance_records RLS disabled';
  end if;
end $$;
