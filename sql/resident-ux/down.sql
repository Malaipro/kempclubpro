-- Roll the application back first. Goal, attendance and award records remain available.
BEGIN;
SET LOCAL lock_timeout = '4s';

DO $patch$
DECLARE
  v_oid regprocedure := 'public._resident_apply_training_award(uuid,uuid,boolean,uuid)'::regprocedure;
  v_definition text := pg_get_functiondef(v_oid);
  v_change record;
BEGIN
  IF strpos(v_definition, 'OR v_event.club_kind IS NULL') = 0 THEN
    RAISE EXCEPTION 'Training NULL guard prerequisite missing';
  END IF;

  FOR v_change IN SELECT * FROM (VALUES
    ($a$OR v_event.club_kind IS NULL$a$, $b$OR v_event.start_time < public._resident_activity_start()
     OR v_event.club_kind IS NULL$b$),
    ($a$AND public.club_week_start(s.start_time, s.week_anchor) = v_week;$a$, $b$AND s.start_time >= public._resident_activity_start()
     AND public.club_week_start(s.start_time, s.week_anchor) = v_week;$b$),
    ($a$IF v_week_found AND v_week_award.status = 'active' THEN$a$, $b$IF v_week_found AND v_week_award.status = 'active' AND NOT p_attended
       AND (v_week_award.history @> '[{"resident_activity":true}]'
         OR (v_points_delta < 0 AND v_week_award.created_at >= public._resident_activity_start()
           AND v_kinds = 2 AND NOT EXISTS (
             SELECT 1 FROM public.schedule_participants sp
             JOIN public.schedules s ON s.id = sp.schedule_id
             WHERE sp.user_id = p_user_id AND sp.attended AND sp.attended_marked_at IS NOT NULL
               AND s.id <> p_schedule_id AND s.schedule_type = 'club'
               AND s.club_kind = v_event.club_kind AND s.start_time >= public._resident_activity_start()
               AND public.club_week_start(s.start_time, s.week_anchor) = v_week
           ))) THEN$b$),
    ($a$'coins', 70, 'tx_id', v_tx_id$a$, $b$'coins', 70, 'tx_id', v_tx_id, 'resident_activity', true$b$),
    ($a$'coins', -70, 'tx_id', v_tx_id$a$, $b$'coins', -70, 'tx_id', v_tx_id, 'resident_activity', true$b$)
  ) AS fragments(before_sql, after_sql) LOOP
    IF strpos(v_definition, v_change.after_sql) = 0 THEN
      RAISE EXCEPTION 'Unexpected installed training award body';
    END IF;
    v_definition := replace(v_definition, v_change.after_sql, v_change.before_sql);
  END LOOP;
  EXECUTE v_definition;
END;
$patch$;

DROP FUNCTION public.get_resident_activity_schedule_history_web();
DROP FUNCTION public.get_resident_activity_dashboard_web();
DROP FUNCTION public.get_resident_activity_rewards_web();
DROP FUNCTION public.get_resident_activity_rating_web();
DROP VIEW public._resident_activity_ranks;
DROP VIEW public._resident_activity_awards;
DROP VIEW public._resident_activity_full_weeks;
DROP VIEW public._resident_activity_visits;
DROP TRIGGER trg_resident_protect_activity_start ON public.schedules;
DROP FUNCTION public._resident_protect_activity_start();
DROP FUNCTION public._resident_activity_start();

COMMIT;
