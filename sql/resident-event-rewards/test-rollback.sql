CREATE TEMP TABLE event_rollback_baseline AS
SELECT pg_get_functiondef('public.founder_confirm_attendance(uuid,jsonb)'::regprocedure) AS founder_function,
       pg_get_functiondef('public.get_resident_activity_dashboard_web()'::regprocedure) AS dashboard_function,
       pg_get_viewdef('public._resident_activity_awards'::regclass) AS awards_view,
       pg_get_functiondef('public.validate_schedule_club_kind()'::regprocedure) AS club_kind_validator;
\ir up.sql
\ir down.sql
SELECT test_expect((SELECT founder_function=pg_get_functiondef('public.founder_confirm_attendance(uuid,jsonb)'::regprocedure)
  AND dashboard_function=pg_get_functiondef('public.get_resident_activity_dashboard_web()'::regprocedure)
  AND awards_view=pg_get_viewdef('public._resident_activity_awards'::regclass)
  AND club_kind_validator=pg_get_functiondef('public.validate_schedule_club_kind()'::regprocedure)
  FROM event_rollback_baseline)
  AND to_regprocedure('public._resident_club_event_rate(text)') IS NULL,
 'empty rollback restores exact installed interfaces');

DO $$
BEGIN
  BEGIN
    UPDATE public.schedules SET club_kind='club_meeting' WHERE id='77000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'expected the original validation rule';
  EXCEPTION WHEN check_violation THEN
    PERFORM public.test_expect(SQLERRM='invalid_club_kind','rolled-back validator rejects meeting kind again');
  END;
END;
$$;

\ir up.sql
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT test_expect(public.founder_confirm_attendance('77000000-0000-0000-0000-000000000001',
 '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":true}]') @> '{"awards":[{"points_delta":10,"coins_delta":15}]}',
 'reapplied migration awards one event without backfill');
RESET ROLE;
