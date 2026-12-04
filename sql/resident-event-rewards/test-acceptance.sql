CREATE FUNCTION pg_temp.mark_event(p_number int,p_attended boolean,
 p_user uuid DEFAULT '00000000-0000-0000-0000-000000000001')
RETURNS jsonb LANGUAGE sql AS $$
 SELECT public.founder_confirm_attendance(('77000000-0000-0000-0000-'||lpad(p_number::text,12,'0'))::uuid,
   jsonb_build_array(jsonb_build_object('user_id',p_user,'attended',p_attended)))
$$;
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT test_expect(pg_temp.mark_event(1,true) @> '{"error":"forbidden"}','resident cannot confirm attendance');
SELECT test_expect(NOT has_function_privilege('authenticated','public._resident_apply_club_event_award(uuid,uuid,boolean,uuid,text)','EXECUTE'),'client cannot write awards directly');
RESET ROLE;
SELECT test_expect(NOT EXISTS (SELECT FROM resident_reward_awards),'unconfirmed attendance has no rewards');
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT test_expect(pg_temp.mark_event(1,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','meeting awards 10 / 15');
SELECT test_expect(pg_temp.mark_event(2,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','banya awards 10 / 15');
SELECT test_expect(pg_temp.mark_event(3,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','sport awards 10 / 15');
SELECT test_expect(pg_temp.mark_event(4,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','visit awards 10 / 15');
SELECT test_expect(pg_temp.mark_event(5,true) @> '{"awards":[{"points_delta":10,"coins_delta":0}]}','lecture awards 10 / 0');
SELECT test_expect(pg_temp.mark_event(6,true) @> '{"awards":[{"points_delta":5,"coins_delta":0}]}','mastermind awards 5 / 0');
SELECT test_expect(pg_temp.mark_event(1,true) @> '{"updated":0,"awards":[]}','repeat confirmation is idempotent');
SELECT test_expect(pg_temp.mark_event(1,true,'00000000-0000-0000-0000-000000000002') @> '{"updated":1,"awards":[]}','unapproved resident does not receive an award');
SELECT test_expect(pg_temp.mark_event(7,true) @> '{"updated":1,"awards":[]}','unknown kind does not receive an award');
SELECT test_expect(pg_temp.mark_event(8,true) @> '{"updated":1,"awards":[]}','November visit excluded');
SELECT test_expect(pg_temp.mark_event(9,true) @> '{"error":"event_not_started"}','future visit cannot be awarded');
SELECT test_expect(pg_temp.mark_event(10,true) @> '{"updated":1,"awards":[]}','previously cancelled event does not receive first award');
SELECT test_expect(pg_temp.mark_event(13,true) @> '{"awards":[{"points_delta":10,"coins_delta":0}]}','existing training rate is unchanged');
SELECT test_expect(public.founder_set_event_kind('77000000-0000-0000-0000-000000000001','lecture') @> '{"error":"event_has_confirmed_attendance"}','cannot alter the rewarded kind');
SELECT test_expect(public.founder_cancel_event_web('77000000-0000-0000-0000-000000000001') @> '{"action":"deactivated"}','cancellation preserves attendance and reward history');
SELECT test_expect(pg_temp.mark_event(1,false) @> '{"awards":[{"points_delta":-10,"coins_delta":-15}]}','correction reverses an existing cancelled-event award');
SELECT test_expect(pg_temp.mark_event(1,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}','restoring decision restores the same award');
SELECT test_expect(public.founder_set_event_kind('77000000-0000-0000-0000-000000000011','club_meeting') @> '{"error":"event_has_confirmed_attendance"}','historical schedule kind stays immutable');
RESET ROLE;

SELECT test_expect(NOT EXISTS (SELECT FROM public._resident_club_event_backfill_candidates),'unreviewed historical visit is excluded');
INSERT INTO public.resident_club_event_reviewed_kinds(schedule_id,club_kind,review_note)
VALUES ('77000000-0000-0000-0000-000000000011','club_meeting','Synthetic explicit review');
SELECT test_expect((SELECT count(*)=1 AND sum(points)=10 AND sum(coins)=15 FROM public._resident_club_event_backfill_candidates),
 'backfill preview selects only the explicitly classified historical visit');
\ir backfill-preview.sql
\ir backfill.sql
\ir backfill.sql
SELECT test_expect((SELECT count(*)=1 AND bool_and(history @> '[{"origin":"backfill"}]') FROM resident_reward_awards
 WHERE schedule_id='77000000-0000-0000-0000-000000000011'),'backfill records one auditable award across retries');
SELECT test_expect(NOT EXISTS (SELECT FROM public._resident_club_event_backfill_candidates),'backfill preview is empty after applying');
SELECT test_expect((SELECT count(*)=7 AND sum(amount)=75 FROM coin_transactions WHERE source_type='resident_club_event'),'one ledger credits, reverses and restores signed coins');

-- Simulate a separately approved future rate change without committing it.
BEGIN;
CREATE OR REPLACE FUNCTION public._resident_club_event_rate(p_kind text)
RETURNS TABLE (points integer, coins integer) LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT 99,99 WHERE p_kind='banya'
$$;
SET LOCAL ROLE authenticated;
SET LOCAL test.uid='00000000-0000-0000-0000-000000000006';
SELECT test_expect(pg_temp.mark_event(2,false) @> '{"awards":[{"points_delta":-10,"coins_delta":-15}]}',
 'reversal reads the original snapshot after a future rate change');
SELECT test_expect(pg_temp.mark_event(2,true) @> '{"awards":[{"points_delta":10,"coins_delta":15}]}',
 'restoration reads the original snapshot after a future rate change');
ROLLBACK;

DO $$
BEGIN
  BEGIN
    UPDATE public.resident_reward_awards SET points=99 WHERE award_kind='club_event';
    RAISE EXCEPTION 'expected protection';
  EXCEPTION WHEN check_violation THEN
    PERFORM test_expect(SQLERRM='club_event_reward_snapshot_immutable','direct update cannot alter historical rates');
  END;
  BEGIN
    UPDATE public.schedules SET club_kind='lecture' WHERE id='77000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'expected protection';
  EXCEPTION WHEN check_violation THEN
    PERFORM test_expect(SQLERRM LIKE 'event_has_confirmed_attendance%','direct schedule edit cannot alter rewarded kind');
  END;
  BEGIN
    UPDATE public.resident_club_event_reviewed_kinds SET club_kind='lecture';
    RAISE EXCEPTION 'expected protection';
  EXCEPTION WHEN check_violation THEN
    PERFORM test_expect(SQLERRM='historical_club_event_classification_is_append_only','reviewed historical kind cannot be rewritten');
  END;
END
$$;
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT test_expect(public.get_resident_activity_dashboard_web() @>
 '{"points":75,"balance":75,"totals":{"total":1},"full_weeks":0,"awards":{"event_count":7,"event_points":65,"event_coins":75}}',
 'dashboard and rank include event rewards without adding to training progress');
SELECT test_expect(public.get_resident_activity_rewards_web() @> '{"awards":[{"award_kind":"club_event","history":[{"points":-10,"coins":-15}]}]}',
 'the existing history returns club event corrections');
SELECT test_expect(public.get_resident_activity_rating_web() @> '{"entries":[{"is_me":true,"total_points":75}]}',
 'the existing rating returns combined points');
RESET ROLE;
