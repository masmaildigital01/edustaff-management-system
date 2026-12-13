-- 013 Final service-role and tenant consistency hardening.
-- Internal workflow RPCs are reached by SECURITY DEFINER public wrappers.
-- Do not leave direct service-role access to private QR issuance.
revoke all on function private.issue_qr(uuid,uuid,uuid)
from public,anon,authenticated,service_role;

-- Tighten the staff-side assignment read branch to the caller's institution.
drop policy if exists assignments_read on public.assignments;
create policy assignments_read on public.assignments
for select to authenticated
using (
  (
    institution_id = (select private.current_institution_id())
    and staff_profile_id = (select private.current_profile_id())
  )
  or (
    institution_id = (select private.current_institution_id())
    and (select private.is_admin_or_supervisor())
  )
);
