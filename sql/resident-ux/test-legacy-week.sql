\set ON_ERROR_STOP on
SELECT public.test_expect(NOT EXISTS (
  SELECT * FROM pre_migration_awards EXCEPT SELECT * FROM resident_reward_awards
), 'cutover leaves existing award rows intact');
SELECT public.test_expect(NOT EXISTS (
  SELECT * FROM pre_migration_wallet EXCEPT SELECT user_id,count(*),sum(amount) FROM coin_transactions GROUP BY user_id
), 'cutover leaves existing wallets and transactions intact');

CREATE FUNCTION pg_temp.legacy_decision(p_number integer, p_attended boolean)
RETURNS jsonb LANGUAGE sql AS $$
 SELECT public.founder_confirm_attendance(('ed010000-0000-0000-0000-' || lpad(p_number::text,12,'0'))::uuid,
  jsonb_build_array(jsonb_build_object('user_id',CASE WHEN p_number < 5 THEN '00000000-0000-0000-0000-000000000001'
      ELSE '00000000-0000-0000-0000-000000000002' END,'attended',p_attended)))
$$;

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000001',false);
SELECT public.test_expect(public.get_resident_activity_dashboard_web() @>
 '{"points":20,"balance":70,"totals":{"total":2},"full_weeks":0,"awards":{"week_coins":0}}',
 'mixed legacy week keeps wallet but November cannot complete December progress');

SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',false);
SELECT public.test_expect(pg_temp.legacy_decision(4,true) @> '{"awards":[{"points_delta":10,"coins_delta":0}]}',
 'qualifying December BJJ reuses already-paid weekly award without another payout');
SELECT public.test_expect(pg_temp.legacy_decision(4,true) @> '{"updated":0,"awards":[]}', 'retry does not pay preexisting weekly bonus again');
SELECT public.test_expect(pg_temp.legacy_decision(1,false) @> '{"updated":1,"awards":[]}', 'correcting November visit does not touch paid December week');
SELECT public.test_expect(pg_temp.legacy_decision(1,true) @> '{"updated":1,"awards":[]}', 'restoring November visit does not create new points');
SELECT public.test_expect(pg_temp.legacy_decision(4,false) @> '{"awards":[{"points_delta":-20,"coins_delta":-70}]}',
 'removing eligible BJJ now reverses training and previously adopted weekly bonus');
SELECT public.test_expect(pg_temp.legacy_decision(4,true) @> '{"awards":[{"points_delta":20,"coins_delta":70}]}',
 'restoration compensates the original bonus exactly once');
SELECT public.test_expect(pg_temp.legacy_decision(5,false) @> '{"updated":1,"awards":[]}', 'prior-week bonus stays in archive even when old attendance is corrected');
SELECT public.test_expect(pg_temp.legacy_decision(5,true) @> '{"updated":1,"awards":[]}', 'archive restoration does not create new awards');
SELECT public.test_expect((SELECT count(*)=1 FROM resident_reward_awards WHERE user_id='00000000-0000-0000-0000-000000000001' AND award_kind='week_full')
 AND (SELECT count(*)=3 AND sum(amount)=70 FROM coin_transactions WHERE user_id='00000000-0000-0000-0000-000000000001'),
 'one weekly ledger row and correct net payout after correction cycle');
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000002',false);
SELECT public.test_expect(public.get_resident_activity_dashboard_web() @> '{"points":0,"balance":70,"full_weeks":0}',
 'archived prior-week bonus does not change progress or historical balance');
