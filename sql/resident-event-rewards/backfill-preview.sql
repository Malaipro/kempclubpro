BEGIN READ ONLY;

SELECT schedule_id,title,start_time AT TIME ZONE 'Europe/Moscow' AS start_msk,club_kind,
       count(*) AS visits,sum(points) AS points,sum(coins) AS coins
FROM public._resident_club_event_backfill_candidates
GROUP BY schedule_id,title,start_time,club_kind ORDER BY start_time,schedule_id;

-- An explicit founder decision is needed before any event in this list can qualify.
SELECT s.id,s.title,s.start_time AT TIME ZONE 'Europe/Moscow' AS start_msk,s.club_kind,count(*) AS visits
FROM public.schedules s
JOIN public.schedule_participants sp ON sp.schedule_id=s.id
JOIN public.profiles p ON p.user_id=sp.user_id
WHERE s.schedule_type='club' AND s.is_active AND s.start_time>=public._resident_activity_start() AND s.start_time<=now()
  AND p.participant_status='club_resident' AND p.approved
  AND sp.attended AND sp.attended_marked_at IS NOT NULL AND public.is_kemp_founder(sp.attended_marked_by)
  AND (s.club_kind IS NULL OR s.club_kind='other')
  AND NOT EXISTS (SELECT FROM public.resident_club_event_reviewed_kinds k WHERE k.schedule_id=s.id)
GROUP BY s.id,s.title,s.start_time,s.club_kind ORDER BY s.start_time,s.id;

COMMIT;
