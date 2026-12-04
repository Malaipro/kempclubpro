CREATE TEMP TABLE compat_validator_before AS
SELECT p.oid,p.proowner,p.proacl,p.proconfig,p.prosecdef,t.oid AS trigger_oid,t.tgenabled
FROM pg_proc p JOIN pg_trigger t ON t.tgfoid=p.oid
WHERE p.oid='public.validate_schedule_club_kind()'::regprocedure
  AND t.tgrelid='public.schedules'::regclass;

\ir up.sql

SELECT public.test_expect(NOT EXISTS (
  SELECT * FROM compat_validator_before EXCEPT
  SELECT p.oid,p.proowner,p.proacl,p.proconfig,p.prosecdef,t.oid,t.tgenabled
  FROM pg_proc p JOIN pg_trigger t ON t.tgfoid=p.oid
  WHERE p.oid='public.validate_schedule_club_kind()'::regprocedure
    AND t.tgrelid='public.schedules'::regclass
), 'validator ownership, ACL, config and trigger binding preserved');

SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
INSERT INTO public.schedules(id,title,activity_type,schedule_type,club_kind,start_time,end_time)
VALUES
 ('77000002-0000-0000-0000-000000000001','Создание встречи','other','club','club_meeting',now()-interval '2 hours',now()-interval '1 hour'),
 ('77000002-0000-0000-0000-000000000002','Выбор вида','other','club',NULL,now()-interval '2 hours',now()-interval '1 hour');
SELECT public.test_expect((SELECT club_kind='club_meeting' FROM public.schedules
  WHERE id='77000002-0000-0000-0000-000000000001'),'create club meeting through schedules validator');
SELECT public.test_expect(public.founder_set_event_kind('77000002-0000-0000-0000-000000000002','club_meeting') @> '{"ok":true}'
  AND NOT EXISTS (SELECT FROM public.schedule_participants WHERE schedule_id='77000002-0000-0000-0000-000000000002'),
  'founder can select meeting kind before any attendance');
DO $$
BEGIN
  BEGIN
    UPDATE public.schedules SET club_kind='unknown_test_kind' WHERE id='77000002-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'expected validator rejection';
  EXCEPTION WHEN check_violation THEN
    PERFORM public.test_expect(SQLERRM='invalid_club_kind','unknown type is still rejected');
  END;
END;
$$;
RESET ROLE;

SELECT public.test_expect(EXISTS (
  SELECT FROM pg_trigger WHERE tgrelid='public.coin_transactions'::regclass
    AND tgfoid='resident_referral_private.guard_ledger()'::regprocedure AND tgenabled IN ('O','A')
),'PR 19 referral ledger trigger is installed and enabled');
INSERT INTO public.schedule_participants(schedule_id,user_id)
VALUES ('77000002-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001');
SET ROLE authenticated;
SELECT public.test_expect(public.founder_confirm_attendance('77000002-0000-0000-0000-000000000002',
 '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]') @> '{"awards":[{"points_delta":10,"coins_delta":15}]}',
 'meeting credits pass the PR 19 guard');
SELECT public.test_expect(public.founder_confirm_attendance('77000002-0000-0000-0000-000000000002',
 '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":false}]') @> '{"awards":[{"points_delta":-10,"coins_delta":-15}]}',
 'meeting reversal passes the PR 19 guard');
SELECT public.test_expect(public.founder_confirm_attendance('77000002-0000-0000-0000-000000000002',
 '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]') @> '{"awards":[{"points_delta":10,"coins_delta":15}]}',
 'meeting restoration passes the PR 19 guard');
RESET ROLE;
SELECT public.test_expect((SELECT count(*)=3 AND sum(amount)=15 AND bool_and(rule_id IS NULL)
  FROM public.coin_transactions WHERE source_type='resident_club_event'),'three linked operations use only the ordinary event source');
DO $$
BEGIN
  BEGIN
    INSERT INTO public.coin_transactions(user_id,amount,reason,source_type)
    VALUES ('00000000-0000-0000-0000-000000000001',1,'Local negative check','referral_lead');
    RAISE EXCEPTION 'expected legacy ledger refusal';
  EXCEPTION WHEN raise_exception THEN
    PERFORM public.test_expect(SQLERRM='paid_intensive_confirmation_required','legacy referral credit remains blocked');
  END;
END;
$$;
