\set ON_ERROR_STOP on
BEGIN;
SET LOCAL TIME ZONE 'America/Los_Angeles';

INSERT INTO public.schedules (id,title,activity_type,start_time,end_time,schedule_type)
VALUES
 ('a1100000-0000-0000-0000-000000000001','БЖЖ','БЖЖ','2026-11-29 21:15Z','2026-11-29 22:15Z','club'),
 ('a1100000-0000-0000-0000-000000000002','ОФП','ОФП','2026-11-30 03:00Z','2026-11-30 04:00Z','club'),
 ('a1100000-0000-0000-0000-000000000003','Кикбоксинг','Кикбоксинг','2026-11-30 03:00Z','2026-11-30 04:00Z','club'),
 ('a1100000-0000-0000-0000-000000000004','БЖЖ','БЖЖ','2026-11-30 03:00Z','2026-11-30 04:00Z','intensive');
SELECT public.test_expect(
  (SELECT array_agg(club_kind ORDER BY id) = ARRAY['training_bjj','training_ofp','training_kick',NULL]
     AND count(*) FILTER (WHERE week_anchor = '2026-11-30') = 3
   FROM public.schedules WHERE id::text LIKE 'a1100000-%'), 'three single kinds, Moscow Monday, intensive untouched');

UPDATE public.schedules SET start_time = '2026-12-07 03:00Z', end_time = '2026-12-07 04:00Z'
WHERE id = 'a1100000-0000-0000-0000-000000000001';
SELECT public.test_expect((SELECT week_anchor = '2026-11-30' FROM public.schedules
  WHERE id = 'a1100000-0000-0000-0000-000000000001'), 'move preserves credit week');

INSERT INTO public.rewards (id,title,description,cost_coins,stock,is_active) VALUES
  ('a1200000-0000-0000-0000-000000000001','Синтетическая награда','Требуются 6 месяцев стажа',70,1,true),
  ('a1200000-0000-0000-0000-000000000002','Скрытая',NULL,10,1,false),
  ('a1200000-0000-0000-0000-000000000003','Нет в наличии',NULL,10,0,true);
INSERT INTO public.schedules (id,title,activity_type,start_time,end_time,schedule_type)
VALUES ('a1100000-0000-0000-0000-000000000005','БЖЖ','БЖЖ',now() - interval '1 hour',now(),'club');

SET ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_expect(public.request_attendance_web('a1100000-0000-0000-0000-000000000005')->>'status' = 'pending', 'self mark free single without booking');
SELECT public.test_expect(public.set_resident_goal_web('a1200000-0000-0000-0000-000000000001')->>'ok' = 'true', 'approved resident can set goal');
SELECT public.test_expect(public.set_resident_goal_web('a1200000-0000-0000-0000-000000000002')->>'error' = 'reward_unavailable', 'inactive goal rejected');
SELECT public.test_expect(public.set_resident_goal_web('a1200000-0000-0000-0000-000000000003')->>'error' = 'reward_unavailable', 'out-of-stock goal rejected');
SELECT public.test_expect(public.get_resident_dashboard_web()->>'goal_id' = 'a1200000-0000-0000-0000-000000000001', 'goal persists on server read');
SELECT public.test_expect(jsonb_array_length(public.get_resident_dashboard_web()->'catalog') = 1, 'catalog uses only available rewards');
SELECT public.test_expect((SELECT (event->>'self_marked_at') IS NOT NULL FROM jsonb_array_elements(public.get_resident_schedule_history_web()->'events') event
  WHERE event->>'id' = 'a1100000-0000-0000-0000-000000000005'), 'history includes own pending status');
SELECT public.test_expect(NOT has_table_privilege('authenticated','public.resident_reward_goals','SELECT,INSERT,UPDATE,DELETE'), 'no direct goal grants');
SELECT public.test_expect(NOT has_function_privilege('anon','public.get_resident_dashboard_web()','EXECUTE'), 'anon cannot read dashboard');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000002',true);
SELECT public.test_expect(public.get_resident_dashboard_web()->'goal_id' = 'null'::jsonb, 'another resident cannot read first goal');
SELECT public.test_expect((SELECT (event->>'self_marked_at') IS NULL FROM jsonb_array_elements(public.get_resident_schedule_history_web()->'events') event
  WHERE event->>'id' = 'a1100000-0000-0000-0000-000000000005'), 'another resident cannot read first attendance');
RESET ROLE;

UPDATE public.profiles SET approved = false WHERE user_id = '00000000-0000-0000-0000-000000000008';
SET ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000008',true);
SELECT public.test_expect(public.get_resident_dashboard_web()->>'error' = 'not_resident'
  AND public.get_resident_schedule_history_web()->>'error' = 'not_resident'
  AND public.set_resident_goal_web('a1200000-0000-0000-0000-000000000001')->>'error' = 'not_resident', 'unapproved user denied dashboard, history and goal mutation');
RESET ROLE;

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
SELECT public.founder_confirm_attendance('a1100000-0000-0000-0000-000000000005', '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]');
DO $$ BEGIN
  UPDATE public.schedules SET title='ОФП', activity_type='ОФП' WHERE id='a1100000-0000-0000-0000-000000000005';
  RAISE EXCEPTION 'protected kind unexpectedly changed';
EXCEPTION WHEN check_violation THEN NULL;
END $$;
UPDATE public.schedules SET is_active=false WHERE id='a1100000-0000-0000-0000-000000000005';
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_expect((public.get_resident_dashboard_web()->>'points')::int = 10, 'founder decision appears in dashboard points');
SELECT public.test_expect((SELECT NOT (event->>'is_active')::boolean AND (event->>'attended')::boolean
  FROM jsonb_array_elements(public.get_resident_schedule_history_web()->'events') event
  WHERE event->>'id' = 'a1100000-0000-0000-0000-000000000005'), 'cancelled event preserves approved history');
SELECT public.test_expect(public.get_resident_dashboard_web()->'rank' = public.get_resident_rating_web()->'my_position', 'dashboard uses the unchanged resident rank');
SELECT public.test_expect((SELECT count(*) = 0 FROM public.coin_transactions), 'goal did not debit coins');

INSERT INTO public.schedules (id,title,activity_type,start_time,end_time,schedule_type)
VALUES ('a1100000-0000-0000-0000-000000000006','БЖЖ','БЖЖ',now() - interval '13 weeks',now() - interval '13 weeks' + interval '1 hour','club');
INSERT INTO public.schedule_participants (schedule_id,user_id)
VALUES ('a1100000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
SELECT public.founder_confirm_attendance('a1100000-0000-0000-0000-000000000006', '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
SELECT public.test_expect((public.get_resident_dashboard_web()->'totals'->>'total')::int = 2, 'dashboard includes attendance from 13 weeks ago');
SELECT public.test_expect(NOT EXISTS (
  SELECT FROM jsonb_array_elements(public.get_resident_checkins_web()->'events') event
  WHERE event->>'schedule_id' = 'a1100000-0000-0000-0000-000000000006'), 'checkins excludes attendance from 13 weeks ago');
ROLLBACK;
