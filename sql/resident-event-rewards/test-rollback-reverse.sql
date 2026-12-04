SELECT test_expect((SELECT count(*)=1 AND bool_and(status='active') FROM public.resident_reward_awards WHERE award_kind='club_event')
  AND (SELECT count(*)=1 AND sum(amount)=15 FROM public.coin_transactions WHERE source_type='resident_club_event'),
  'refused rollback preserves active award and balance');
SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000006';
SELECT test_expect(public.founder_confirm_attendance('77000000-0000-0000-0000-000000000001',
 '[{"user_id":"00000000-0000-0000-0000-000000000001","attended":false}]') @> '{"awards":[{"points_delta":-10,"coins_delta":-15}]}',
 'founder can still correct the decision after refused rollback');
RESET ROLE;
