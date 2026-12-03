\set ON_ERROR_STOP on
SELECT public.test_expect(to_regprocedure('public.get_resident_activity_dashboard_web()') IS NULL
  AND to_regprocedure('public.get_resident_dashboard_web()') IS NOT NULL, 'rollback restores previous app API');
SELECT public.test_expect((SELECT count(*)=4 AND sum(points)=40 FROM public.resident_reward_awards)
  AND (SELECT sum(amount)=87 FROM public.coin_transactions)
  AND (SELECT count(*)=1 FROM public.resident_reward_goals), 'rollback preserves awards, wallet and goal');
SELECT public.test_expect((SELECT club_kind IS NULL AND week_anchor IS NULL FROM schedules WHERE id='e2100000-0000-0000-0000-000000000004'), 'OFP rollback restores original classification');
SELECT public.test_expect(strpos(pg_get_functiondef('public._resident_apply_training_award(uuid,uuid,boolean,uuid)'::regprocedure), 'OR v_event.club_kind IS NULL')>0
  AND strpos(pg_get_functiondef('public._resident_apply_training_award(uuid,uuid,boolean,uuid)'::regprocedure), '_resident_activity_start')=0,
  'rollback preserves earlier NULL guard');
