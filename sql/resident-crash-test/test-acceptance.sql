SELECT public.test_expect(NOT EXISTS (
  SELECT expected.kind,expected.points,expected.coins FROM (VALUES
    ('club_meeting',10,15),('banya',10,15),('sport',10,15),('excursion',10,15),('lecture',10,0),('mastermind',5,0)
  ) AS expected(kind,points,coins)
  LEFT JOIN LATERAL public._resident_club_event_rate(expected.kind) actual ON true
  WHERE (actual.points,actual.coins) IS DISTINCT FROM (expected.points,expected.coins)
),'all existing event rates survive the incremental patch');

SELECT public.test_expect((SELECT count(*)=1 AND sum(points)=20 AND sum(coins)=30
  FROM public._resident_club_event_backfill_candidates WHERE club_kind='crash_test'),
  'preview includes only the explicitly classified confirmed visit on or after Dec 1');

BEGIN;
INSERT INTO public.resident_club_event_reviewed_kinds(schedule_id,club_kind,review_note)
VALUES ('77000003-0000-0000-0000-000000000003','crash_test','Synthetic operator review');
SELECT public.test_expect((SELECT count(*)=2 FROM public._resident_club_event_backfill_candidates
  WHERE club_kind='crash_test') AND (SELECT club_kind IS NULL FROM public.schedules
  WHERE id='77000003-0000-0000-0000-000000000003'),'historical review preserves the original schedule kind');
ROLLBACK;

CREATE FUNCTION pg_temp.dashboard_matches(p_points int,p_coins int,p_crashes int)
RETURNS boolean LANGUAGE sql AS $$
 SELECT public.get_resident_activity_dashboard_web() @> jsonb_build_object(
   'points',p_points,'balance',p_coins,'full_weeks',0,'totals','{"total":1,"training_ofp":1}'::jsonb,
   'awards',jsonb_build_object('event_count',1,'event_points',10,'event_coins',15,
     'crash_test_count',p_crashes,'crash_test_points',20*p_crashes,'crash_test_coins',30*p_crashes))
 AND public.get_resident_activity_rating_web() @> jsonb_build_object('entries',jsonb_build_array(
   jsonb_build_object('is_me',true,'total_points',p_points)))
$$;

SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(pg_temp.dashboard_matches(20,15,0),'initial 20/15, one training and one ordinary event');
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000001',true)
  @> '{"error":"forbidden"}','resident cannot confirm crash attendance');

SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000001',true)
  @> '{"awards":[{"points_delta":20,"coins_delta":30}]}','founder awards 20/30');
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000001',true)
  @> '{"updated":0,"awards":[]}','repeat confirmation is idempotent');
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(pg_temp.dashboard_matches(40,45,1),'award updates rating and wallet without double counting events');
SELECT public.test_expect(public.get_resident_activity_rewards_web() @>
  '{"awards":[{"title":"Краш-тест","history":[{"points":20,"coins":30}]}]}','existing history lists crash tests');

SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000001',false)
  @> '{"awards":[{"points_delta":-20,"coins_delta":-30}]}','founder reverses 20/30');
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(pg_temp.dashboard_matches(20,15,0),'reversal restores 20/15 and zero crash tests');
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT public.test_expect(pg_temp.mark('77000003-0000-0000-0000-000000000001',true)
  @> '{"awards":[{"points_delta":20,"coins_delta":30}]}','restoration reuses the recorded 20/30');
SET test.uid='00000000-0000-0000-0000-000000000001';
SELECT public.test_expect(pg_temp.dashboard_matches(40,45,1),'restoration returns 40/45 and one crash test');
RESET ROLE;

SELECT public.test_expect((
  SELECT array_agg(tx.amount ORDER BY audit.n)=ARRAY[30,-30,30]
  FROM public.resident_reward_awards a
  CROSS JOIN LATERAL jsonb_array_elements(a.history) WITH ORDINALITY AS audit(entry,n)
  JOIN public.coin_transactions tx ON tx.id=(audit.entry->>'tx_id')::uuid AND tx.source_id=a.id
    AND tx.user_id=a.user_id AND tx.created_by=(audit.entry->>'by')::uuid
  WHERE a.schedule_id='77000003-0000-0000-0000-000000000001'
),'all monetary operations link to the immutable award audit');

CREATE POLICY crash_fixture_admin_coins ON public.coin_transactions FOR ALL TO authenticated
USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coin_transactions TO authenticated;
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000005';
DO $$
BEGIN
  BEGIN
    PERFORM public.award_coins_by_rule('00000000-0000-0000-0000-000000000001',
      'training_attendance','resident_club_event',gen_random_uuid(),'fixture',30);
    RAISE EXCEPTION 'expected generic RPC block';
  EXCEPTION WHEN insufficient_privilege THEN
    PERFORM public.test_expect(SQLERRM='club_event_coin_operation_requires_audit','generic coin RPC cannot forge crash test coins');
  END;
  BEGIN
    DELETE FROM public.coin_transactions WHERE source_type='resident_club_event' AND abs(amount)=30;
    RAISE EXCEPTION 'expected immutable crash audit';
  EXCEPTION WHEN insufficient_privilege THEN
    PERFORM public.test_expect(SQLERRM='club_event_coin_operation_is_immutable','admin cannot remove crash test coin rows');
  END;
END $$;
RESET ROLE;
\ir backfill-preview.sql
