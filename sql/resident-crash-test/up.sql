-- Incremental patch. The club event rewards and ledger guard from PR #21
-- must already be installed.
BEGIN;
SET LOCAL lock_timeout = '4s';
SET LOCAL search_path = pg_catalog, public;
LOCK TABLE public.schedules IN EXCLUSIVE MODE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_trigger
    WHERE tgrelid='public.coin_transactions'::regclass
      AND tgfoid=to_regprocedure('public._resident_guard_club_event_coins()')
      AND tgenabled IN ('O','A')
  ) OR NOT EXISTS (
    SELECT FROM pg_trigger
    WHERE tgrelid='public.resident_reward_awards'::regclass
      AND tgfoid=to_regprocedure('public._resident_check_club_event_coin_audit()')
      AND tgenabled IN ('O','A')
  ) THEN RAISE EXCEPTION 'Install the PR 21 ledger guards before crash test rewards'; END IF;
END;
$$;

CREATE TABLE public.resident_crash_test_rollback_defs (
  object_name text PRIMARY KEY,
  prior_definition text NOT NULL,
  installed_definition text
);
ALTER TABLE public.resident_crash_test_rollback_defs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.resident_crash_test_rollback_defs FROM PUBLIC,anon,authenticated,service_role;

INSERT INTO public.resident_crash_test_rollback_defs(object_name,prior_definition)
SELECT signature,pg_get_functiondef(signature::regprocedure)
FROM unnest(ARRAY['public._resident_club_event_rate(text)','public.get_resident_activity_dashboard_web()']) f(signature)
UNION ALL
SELECT 'reviewed_kind_check',pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid='public.resident_club_event_reviewed_kinds'::regclass
  AND conname='resident_club_event_reviewed_kinds_club_kind_check';

DO $$
DECLARE v record; v_body text; v_new text;
BEGIN
  IF (SELECT count(*) FROM public.resident_crash_test_rollback_defs)<>3 THEN
    RAISE EXCEPTION 'Missing PR 21 crash test prerequisites';
  END IF;
  FOR v IN SELECT * FROM (VALUES
    ('public._resident_club_event_rate(text)',
      $old$('mastermind',5,0)$old$,
      $new$('mastermind',5,0), ('crash_test',20,30)$new$),
    ('public.get_resident_activity_dashboard_web()',
      $old$'event_count', count(*) FILTER (WHERE award_kind = 'club_event'),
    'event_points', COALESCE(sum(points) FILTER (WHERE award_kind = 'club_event'),0),
    'event_coins', COALESCE(sum(coins) FILTER (WHERE award_kind = 'club_event'),0)$old$,
      $new$'event_count', count(*) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind' IS DISTINCT FROM 'crash_test'),
    'event_points', COALESCE(sum(points) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind' IS DISTINCT FROM 'crash_test'),0),
    'event_coins', COALESCE(sum(coins) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind' IS DISTINCT FROM 'crash_test'),0),
    'crash_test_count', count(*) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind'='crash_test'),
    'crash_test_points', COALESCE(sum(points) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind'='crash_test'),0),
    'crash_test_coins', COALESCE(sum(coins) FILTER (WHERE award_kind='club_event' AND history->0->>'club_kind'='crash_test'),0)$new$),
    ('reviewed_kind_check',$old$'mastermind'::text$old$,$new$'mastermind'::text, 'crash_test'::text$new$)
  ) AS patch(object_name,before_sql,after_sql) LOOP
    SELECT prior_definition INTO STRICT v_body FROM public.resident_crash_test_rollback_defs
    WHERE object_name=v.object_name;
    IF length(v_body)-length(replace(v_body,v.before_sql,''))<>length(v.before_sql)
       OR strpos(v_body,quote_literal('crash_test'))>0 THEN
      RAISE EXCEPTION 'Unexpected PR 21 definition: %',v.object_name;
    END IF;
    v_new := replace(v_body,v.before_sql,v.after_sql);
    IF v.object_name='reviewed_kind_check' THEN
      ALTER TABLE public.resident_club_event_reviewed_kinds
        DROP CONSTRAINT resident_club_event_reviewed_kinds_club_kind_check;
      EXECUTE 'ALTER TABLE public.resident_club_event_reviewed_kinds ADD CONSTRAINT '
        ||'resident_club_event_reviewed_kinds_club_kind_check '||v_new;
    ELSE
      EXECUTE v_new;
    END IF;
  END LOOP;
END;
$$;

UPDATE public.resident_crash_test_rollback_defs
SET installed_definition=CASE object_name
  WHEN 'reviewed_kind_check' THEN (
    SELECT pg_get_constraintdef(oid) FROM pg_constraint
    WHERE conrelid='public.resident_club_event_reviewed_kinds'::regclass
      AND conname='resident_club_event_reviewed_kinds_club_kind_check')
  ELSE pg_get_functiondef(object_name::regprocedure) END;
COMMIT;
