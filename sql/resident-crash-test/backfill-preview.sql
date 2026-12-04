-- Candidates only. Uses the existing founder, date and duplicate checks.
BEGIN READ ONLY;
SELECT schedule_id,title,start_time AT TIME ZONE 'Europe/Moscow' AS start_msk,
       count(*) AS confirmed_visits, sum(points) AS points, sum(coins) AS coins
FROM public._resident_club_event_backfill_candidates
WHERE club_kind='crash_test'
GROUP BY schedule_id,title,start_time ORDER BY start_time,schedule_id;
COMMIT;
