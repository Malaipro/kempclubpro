-- Empty-only rollback. Preserve financial, attendance and review history.
BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL search_path = pg_catalog, public;
-- Confirmations and backfill acquire a schedule row lock before writing awards.
LOCK TABLE public.schedules IN EXCLUSIVE MODE;
LOCK TABLE public.resident_club_event_reviewed_kinds,public.resident_reward_awards IN ACCESS EXCLUSIVE MODE;
LOCK TABLE public.coin_transactions IN SHARE ROW EXCLUSIVE MODE;

DO $$
DECLARE v record; v_current text;
BEGIN
  IF EXISTS (SELECT FROM public.resident_reward_awards WHERE award_kind='club_event')
     OR EXISTS (SELECT FROM public.resident_club_event_reviewed_kinds)
     OR EXISTS (SELECT FROM public.coin_transactions WHERE source_type='resident_club_event')
  THEN RAISE EXCEPTION 'Club event rollback refused: retain existing award and review history'; END IF;

  IF EXISTS (SELECT FROM public.schedules WHERE club_kind='club_meeting') THEN
    RAISE EXCEPTION 'Club event rollback refused: existing club_meeting schedules require the validator';
  END IF;

  IF (SELECT count(*) FROM public.resident_club_event_rollback_defs) <> 6 THEN
    RAISE EXCEPTION 'Club event rollback refused: incomplete definition snapshot';
  END IF;
  FOR v IN SELECT * FROM public.resident_club_event_rollback_defs LOOP
    v_current := CASE v.object_name
      WHEN 'activity_awards_view' THEN pg_get_viewdef('public._resident_activity_awards'::regclass)
      WHEN 'award_kind_check' THEN (
        SELECT pg_get_constraintdef(oid) FROM pg_constraint
        WHERE conrelid='public.resident_reward_awards'::regclass AND conname='resident_reward_awards_award_kind_check')
      ELSE pg_get_functiondef(v.object_name::regprocedure) END;
    IF v.installed_definition IS NULL OR v_current IS DISTINCT FROM v.installed_definition THEN
      RAISE EXCEPTION 'Club event rollback refused: installed definition changed for %',v.object_name;
    END IF;
  END LOOP;

  FOR v IN SELECT * FROM public.resident_club_event_rollback_defs LOOP
    CASE v.object_name
      WHEN 'activity_awards_view' THEN
        EXECUTE 'CREATE OR REPLACE VIEW public._resident_activity_awards WITH (security_invoker=true) AS '||v.prior_definition;
      WHEN 'award_kind_check' THEN
        EXECUTE 'ALTER TABLE public.resident_reward_awards DROP CONSTRAINT resident_reward_awards_award_kind_check, '
          ||'ADD CONSTRAINT resident_reward_awards_award_kind_check '||v.prior_definition;
      ELSE EXECUTE v.prior_definition;
    END CASE;
  END LOOP;
END;
$$;

DROP VIEW public._resident_club_event_backfill_candidates;
DROP TRIGGER trg_resident_guard_club_event_coins ON public.coin_transactions;
DROP TRIGGER trg_resident_check_club_event_coin_audit ON public.resident_reward_awards;
DROP TRIGGER trg_resident_preserve_club_event_award ON public.resident_reward_awards;
DROP TRIGGER trg_resident_validate_reviewed_event_kind ON public.resident_club_event_reviewed_kinds;
DROP FUNCTION public._resident_apply_club_event_award(uuid,uuid,boolean,uuid,text);
DROP FUNCTION public._resident_effective_club_event_kind(uuid,text);
DROP FUNCTION public._resident_club_event_rate(text);
DROP FUNCTION public._resident_validate_reviewed_event_kind();
DROP FUNCTION public._resident_preserve_club_event_award();
DROP FUNCTION public._resident_guard_club_event_coins();
DROP FUNCTION public._resident_check_club_event_coin_audit();
DROP TABLE public.resident_club_event_reviewed_kinds;
DROP TABLE public.resident_club_event_rollback_defs;
DROP INDEX public.uq_resident_reward_club_event;
COMMIT;
