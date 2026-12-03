\set ON_ERROR_STOP on
SET timezone TO 'Asia/Dubai';
CREATE FUNCTION pg_temp.confirm(p_number integer, p_attended boolean DEFAULT true)
RETURNS jsonb LANGUAGE sql AS $$
 SELECT public.founder_confirm_attendance(('e2100000-0000-0000-0000-' || lpad(p_number::text,12,'0'))::uuid,
  jsonb_build_array(jsonb_build_object('user_id','00000000-0000-0000-0000-000000000001','attended',p_attended)))
$$;

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public._resident_activity_start() = '2026-11-30 21:00Z'::timestamptz, 'exact Moscow cutover, independent of session timezone');
SELECT public.test_expect(public.get_resident_activity_dashboard_web() @> '{"totals":{"total":0},"points":0,"balance":17,"goal_id":"e2200000-0000-0000-0000-000000000001"}',
  'November confirmation excluded and wallet and goal preserved');
SELECT public.test_expect((SELECT total_points=4 FROM leaderboard WHERE user_id=auth.uid()), 'intensive points unchanged');
SELECT public.test_expect((SELECT count(DISTINCT entry->>'position')=1 AND min((entry->>'position')::int)=1
  FROM jsonb_array_elements(public.get_resident_activity_rating_web()->'entries') entry), 'zero point residents share one place despite unequal intensive points');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_expect(pg_temp.confirm(2) @> '{"ok":true,"updated":1,"awards":[]}', 'November 30 in the cutover week earns nothing');
SELECT public.test_expect(pg_temp.confirm(7) @> '{"ok":true,"updated":1,"awards":[]}', 'NULL protection still prevents awards');
SELECT public.test_expect(pg_temp.confirm(5) @> '{"awards":[{"points_delta":10,"coins_delta":0}]}', 'eligible OFP earns ten');
SELECT public.test_expect(pg_temp.confirm(6) @> '{"awards":[{"points_delta":10,"coins_delta":0}]}', 'historical BJJ does not complete the cutoff week');
SELECT public.test_expect(pg_temp.confirm(3) @> '{"awards":[{"points_delta":20,"coins_delta":70}]}', 'midnight boundary eligible and completes full week');
SELECT public.test_expect(pg_temp.confirm(3) @> '{"ok":true,"updated":0,"awards":[]}', 'repeat decision idempotent');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.get_resident_activity_dashboard_web() @> '{"points":40,"rank":1,"balance":87,"totals":{"total":3},"full_weeks":1,"awards":{"training_count":3,"week_points":10,"week_coins":70}}',
 'dashboard reconciles confirmed visits, award counts and balances');
SELECT public.test_expect((public.get_resident_activity_rating_web()->'entries'->0) @> '{"position":1,"total_points":40,"is_me":true}', 'rating matches dashboard');
SELECT public.test_expect(jsonb_array_length(public.get_resident_activity_rewards_web()->'awards')=4, 'own reward history includes weekly bonus');
BEGIN;
INSERT INTO public.schedule_participants(schedule_id,user_id)
SELECT id,'00000000-0000-0000-0000-000000000002' FROM schedules WHERE id IN (
  'e2100000-0000-0000-0000-000000000003','e2100000-0000-0000-0000-000000000005','e2100000-0000-0000-0000-000000000006');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
SELECT public.founder_confirm_attendance(id,'[{"user_id":"00000000-0000-0000-0000-000000000002","attended":true}]')
FROM schedules WHERE id IN (
  'e2100000-0000-0000-0000-000000000003','e2100000-0000-0000-0000-000000000005','e2100000-0000-0000-0000-000000000006');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_expect((SELECT array_agg(e->>'user_id' ORDER BY n) =
  ARRAY['00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002']
  FROM jsonb_array_elements(public.get_resident_activity_rating_web()->'entries') WITH ORDINALITY r(e,n)
  WHERE e @> '{"total_points":40,"position":1}'), 'positive ties share a stable place');
ROLLBACK;


SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_expect(pg_temp.confirm(5,false) @> '{"awards":[{"points_delta":-20,"coins_delta":-70}]}', 'correction reverses qualifying bonus and training');
SELECT public.test_expect(pg_temp.confirm(5) @> '{"awards":[{"points_delta":20,"coins_delta":70}]}', 'restoration writes a fresh coin transaction');
SELECT public.test_expect((SELECT count(*)=1 FROM resident_reward_awards WHERE award_kind='week_full'), 'one weekly ledger entry across confirm, reverse and restore');
SELECT public.test_expect((SELECT count(*)=3 AND sum(amount)=70 FROM coin_transactions WHERE source_type='resident_week_full'), 'compensating coin operations and net award');
DO $$ BEGIN
  UPDATE schedules SET start_time='2026-11-30 20:00+03', end_time='2026-11-30 21:00+03'
  WHERE id='e2100000-0000-0000-0000-000000000003';
  RAISE EXCEPTION 'confirmed training moved across accounting start';
EXCEPTION WHEN check_violation THEN
  PERFORM public.test_expect(SQLERRM='resident_activity_confirmed_event_cannot_cross_period','cross-period move of confirmed event is rejected');
END $$;
UPDATE schedules SET start_time=now()+interval '7 days',end_time=now()+interval '7 days 1 hour'
WHERE id='e2100000-0000-0000-0000-000000000003';
SELECT public.test_expect((SELECT week_anchor='2026-11-30' FROM schedules WHERE id='e2100000-0000-0000-0000-000000000003'), 'ordinary move retains original credit week');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(EXISTS (SELECT FROM jsonb_array_elements(public.get_resident_activity_schedule_history_web()->'events') e
  WHERE e @> '{"id":"e2100000-0000-0000-0000-000000000003","attended":true,"points_awarded":10}'),
  'confirmed move to upcoming retains own attendance and points');

INSERT INTO public.schedules(id,title,activity_type,start_time,end_time,schedule_type)
SELECT 'e2100000-0000-0000-0000-000000000008','БЖЖ','БЖЖ',start_time,start_time+interval '1 hour','club'
FROM (SELECT (date_trunc('week', now() AT TIME ZONE 'Europe/Moscow') - interval '1 second') AT TIME ZONE 'Europe/Moscow' AS start_time) prev;

SET ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.request_attendance_web('e2100000-0000-0000-0000-000000000008')->>'status'='pending',
 'self-mark last week works without registration');
SELECT public.test_expect(EXISTS (SELECT FROM jsonb_array_elements(public.get_resident_activity_schedule_history_web()->'events') e
 WHERE e @> '{"id":"e2100000-0000-0000-0000-000000000008","registered":true}' AND e->>'self_marked_at' IS NOT NULL),
 'calendar returns pending attendance for current resident');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
SELECT public.test_expect(EXISTS (SELECT FROM jsonb_array_elements(public.get_resident_activity_schedule_history_web()->'events') e
 WHERE e @> '{"id":"e2100000-0000-0000-0000-000000000008","registered":false,"self_marked_at":null,"points_awarded":null}'),
 'calendar isolates attendance and awards between users');
SELECT public.test_expect(public.get_resident_activity_rewards_web() @> '{"awards":[]}', 'award history isolated');
SELECT public.test_expect(NOT has_table_privilege('authenticated','public._resident_activity_awards','SELECT')
 AND NOT has_function_privilege('anon','public.get_resident_activity_rating_web()','EXECUTE'), 'internal view and anonymous RPC stay closed');
SELECT set_config('test.uid','',false);
SELECT public.test_expect(public.get_resident_activity_rating_web()->>'error'='not_resident', 'rating requires an approved resident');
RESET ROLE;
