-- DEVELOPMENT ONLY. All records are fictional. Run only on local/dev project.
-- Create Auth users separately via Supabase Dashboard or local Auth admin workflow.
-- Replace the UUID placeholders with Auth user IDs created in your dev environment.
begin;
insert into public.institutions(id,name,slug,timezone,currency_code)
values ('10000000-0000-4000-8000-000000000001','Contoh Lembaga EduStaff','contoh-edustaff','Asia/Jakarta','IDR')
on conflict(id) do nothing;
insert into public.institution_settings(institution_id)
values ('10000000-0000-4000-8000-000000000001') on conflict do nothing;
insert into public.units(id,institution_id,name)
values ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Unit Pendidikan')
on conflict do nothing;
insert into public.classes(id,institution_id,unit_id,name)
values ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',
'20000000-0000-4000-8000-000000000001','Kelas Contoh')
on conflict do nothing;
insert into public.locations(id,institution_id,name,latitude,longitude,geofence_radius_m)
values ('40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',
'Lokasi Contoh',-7.1390,110.4050,150) on conflict do nothing;
insert into public.task_types(id,institution_id,name,honor_eligible)
values ('50000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Kegiatan Contoh',true)
on conflict do nothing;
commit;
