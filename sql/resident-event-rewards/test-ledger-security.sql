-- Mirror the reported production admin DML policy for this disposable test.
CREATE POLICY test_coin_admin_dml ON public.coin_transactions FOR ALL TO authenticated
  USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.coin_transactions TO authenticated;

CREATE FUNCTION pg_temp.expect_coin_guard(statement text, expected text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_error text;
BEGIN
  BEGIN EXECUTE statement; EXCEPTION WHEN insufficient_privilege THEN v_error := SQLERRM; END;
  PERFORM public.test_expect(v_error=expected,expected);
END;
$$;

SET ROLE authenticated;
SET test.uid='00000000-0000-0000-0000-000000000005';
SELECT pg_temp.expect_coin_guard($q$INSERT INTO public.coin_transactions(user_id,amount,reason,source_type,source_id,created_by)
 VALUES ('00000000-0000-0000-0000-000000000001',15,'Synthetic direct insert','resident_club_event',gen_random_uuid(),auth.uid())$q$,
 'club_event_coin_operation_requires_audit');
SELECT pg_temp.expect_coin_guard($q$SELECT public.award_coins_by_rule('00000000-0000-0000-0000-000000000001',
 'training_attendance','resident_club_event',gen_random_uuid(),'Synthetic generic operation',15)$q$,
 'club_event_coin_operation_requires_audit');
SELECT pg_temp.expect_coin_guard($q$UPDATE public.coin_transactions SET amount=999
 WHERE source_type='resident_club_event'$q$,'club_event_coin_operation_is_immutable');
SELECT pg_temp.expect_coin_guard($q$UPDATE public.coin_transactions SET source_type='admin_manual'
 WHERE source_type='resident_club_event'$q$,'club_event_coin_operation_is_immutable');
SELECT pg_temp.expect_coin_guard($q$DELETE FROM public.coin_transactions
 WHERE source_type='resident_club_event'$q$,'club_event_coin_operation_is_immutable');

SELECT public.test_expect(public.admin_adjust_coins('00000000-0000-0000-0000-000000000001',2,'Synthetic adjustment')=17,
 'ordinary administrative adjustment is preserved');
SELECT pg_temp.expect_coin_guard($q$UPDATE public.coin_transactions SET source_type='resident_club_event'
 WHERE reason='Synthetic adjustment'$q$,'club_event_coin_operation_requires_audit');
RESET ROLE;

SELECT public.test_expect((
  SELECT count(*)=3 AND count(DISTINCT tx.id)=3
    AND bool_and(tx.amount=(audit.entry->>'coins')::int AND tx.created_by=(audit.entry->>'by')::uuid)
  FROM public.resident_reward_awards a
  CROSS JOIN LATERAL jsonb_array_elements(a.history) audit(entry)
  JOIN public.coin_transactions tx ON tx.id=(audit.entry->>'tx_id')::uuid
    AND tx.source_id=a.id AND tx.user_id=a.user_id AND tx.source_type='resident_club_event'
  WHERE a.award_kind='club_event'
), 'credit, reversal and restoration each link to the exact award and audit entry');

DO $$
BEGIN
  BEGIN
    UPDATE public.resident_reward_awards
    SET history=history||jsonb_build_array(jsonb_build_object('tx_id',gen_random_uuid(),'coins',15))
    WHERE award_kind='club_event';
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE EXCEPTION 'expected orphan audit to be rejected';
  EXCEPTION WHEN check_violation THEN
    PERFORM public.test_expect(SQLERRM='club_event_audit_requires_coin_operation','audit without coin row cannot commit');
  END;
END;
$$;
