-- Roll back before any crash test award or historical classification exists.
BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL search_path = pg_catalog, public;
LOCK TABLE public.schedules IN EXCLUSIVE MODE;
LOCK TABLE public.resident_club_event_reviewed_kinds,public.resident_reward_awards IN ACCESS EXCLUSIVE MODE;

DO $$
DECLARE v record; v_current text;
BEGIN
  IF EXISTS (SELECT FROM public.resident_reward_awards
      WHERE award_kind='club_event' AND history @> '[{"club_kind":"crash_test"}]')
     OR EXISTS (SELECT FROM public.resident_club_event_reviewed_kinds WHERE club_kind='crash_test') THEN
    RAISE EXCEPTION 'Crash test rollback refused: retain crash test awards and reviewed classifications';
  END IF;
  IF (SELECT count(*) FROM public.resident_crash_test_rollback_defs)<>3 THEN
    RAISE EXCEPTION 'Crash test rollback refused: incomplete definition snapshot';
  END IF;
  FOR v IN SELECT * FROM public.resident_crash_test_rollback_defs LOOP
    v_current := CASE v.object_name
      WHEN 'reviewed_kind_check' THEN (
        SELECT pg_get_constraintdef(oid) FROM pg_constraint
        WHERE conrelid='public.resident_club_event_reviewed_kinds'::regclass
          AND conname='resident_club_event_reviewed_kinds_club_kind_check')
      ELSE pg_get_functiondef(v.object_name::regprocedure) END;
    IF v.installed_definition IS NULL OR v_current IS DISTINCT FROM v.installed_definition THEN
      RAISE EXCEPTION 'Crash test rollback refused: installed definition changed for %',v.object_name;
    END IF;
  END LOOP;
  FOR v IN SELECT * FROM public.resident_crash_test_rollback_defs LOOP
    IF v.object_name='reviewed_kind_check' THEN
      ALTER TABLE public.resident_club_event_reviewed_kinds
        DROP CONSTRAINT resident_club_event_reviewed_kinds_club_kind_check;
      EXECUTE 'ALTER TABLE public.resident_club_event_reviewed_kinds ADD CONSTRAINT '
        ||'resident_club_event_reviewed_kinds_club_kind_check '||v.prior_definition;
    ELSE
      EXECUTE v.prior_definition;
    END IF;
  END LOOP;
END;
$$;

DROP TABLE public.resident_crash_test_rollback_defs;
COMMIT;
