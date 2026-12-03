\set ON_ERROR_STOP on
BEGIN;

INSERT INTO public.schedules (id, title, activity_type, start_time, end_time, schedule_type, club_kind, booking_mode)
VALUES
 ('a1300000-0000-0000-0000-000000000001','Встреча без категории','Встреча',now()-interval '2 hours',now(),'club',NULL,'free'),
 ('a1300000-0000-0000-0000-000000000002','Встреча с категорией','Встреча',now()-interval '2 hours',now(),'club','other','free'),
 ('a1300000-0000-0000-0000-000000000003','Платный семинар','Семинар',now()-interval '2 hours',now(),'club',NULL,'paid');

-- Synthetic participants, including a participant already admitted to the paid event.
INSERT INTO public.schedule_participants (schedule_id, user_id)
SELECT id, '00000000-0000-0000-0000-000000000001' FROM public.schedules
WHERE id::text LIKE 'a1300000-%';

SET LOCAL ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);
DO $$
DECLARE
  v_event uuid;
  v_marks constant jsonb := '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]';
  v_result jsonb;
BEGIN
  FOREACH v_event IN ARRAY ARRAY[
    'a1300000-0000-0000-0000-000000000001',
    'a1300000-0000-0000-0000-000000000002',
    'a1300000-0000-0000-0000-000000000003'
  ]::uuid[] LOOP
    v_result := public.founder_confirm_attendance(v_event, v_marks);
    PERFORM public.test_expect(v_result @> '{"ok":true,"updated":1}' AND v_result->'awards' = '[]',
      v_event || ': confirm attendance without points or coins');
    v_result := public.founder_confirm_attendance(v_event, v_marks);
    PERFORM public.test_expect(v_result @> '{"ok":true,"updated":0}' AND v_result->'awards' = '[]',
      v_event || ': repeat confirmation without points or coins');
  END LOOP;
END $$;
RESET ROLE;

SELECT public.test_expect((SELECT count(*) = 3 FROM public.schedule_participants
  WHERE schedule_id::text LIKE 'a1300000-%' AND attended AND attended_marked_at IS NOT NULL),
  'all three attendance decisions persisted');
SELECT public.test_expect(NOT EXISTS (SELECT FROM public.resident_reward_awards
  WHERE user_id = '00000000-0000-0000-0000-000000000001'), 'no training or weekly awards');
SELECT public.test_expect(NOT EXISTS (SELECT FROM public.coin_transactions
  WHERE user_id = '00000000-0000-0000-0000-000000000001'), 'no coin transactions');
SELECT public.test_expect(
  NOT has_function_privilege('anon','public._resident_apply_training_award(uuid,uuid,boolean,uuid)','EXECUTE')
  AND NOT has_function_privilege('authenticated','public._resident_apply_training_award(uuid,uuid,boolean,uuid)','EXECUTE')
  AND has_function_privilege('service_role','public._resident_apply_training_award(uuid,uuid,boolean,uuid)','EXECUTE'),
  'award function ACL stays internal');
ROLLBACK;
