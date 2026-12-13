-- Concurrency test plan (run from two independent authenticated sessions simultaneously).
-- Both sessions submit the same valid QR token for the same assignment.
-- Expected: exactly one attendance_records row; one request succeeds; the other receives
-- token_invalid_expired_or_used or token_race_lost. Verify:
select assignment_id, count(*) as attendance_count
from public.attendance_records
group by assignment_id
having count(*) > 1;
-- Expected result: zero rows.
