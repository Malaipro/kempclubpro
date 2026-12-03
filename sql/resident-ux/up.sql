-- KEMP-RESIDENT-UX-02. Apply after resident-dashboard and the training NULL guard.
BEGIN;
SET LOCAL lock_timeout = '4s';

CREATE FUNCTION public._resident_activity_start()
RETURNS timestamptz LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT timestamptz '2026-12-01 00:00:00 Europe/Moscow' $$;

-- Keep the installed award implementation and its ACL. Match only reviewed fragments.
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
    IF strpos(v_definition, v_change.before_sql) = 0 OR strpos(v_definition, v_change.after_sql) > 0 THEN
      RAISE EXCEPTION 'Unexpected installed training award body';
    END IF;
    v_definition := replace(v_definition, v_change.before_sql, v_change.after_sql);
  END LOOP;
  EXECUTE v_definition;
END;
$patch$;

-- A move of an unconfirmed training uses its new actual date and existing credit week.
-- Once confirmed, prohibit moving it across the accounting start to keep awards reversible.
CREATE FUNCTION public._resident_protect_activity_start()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF OLD.schedule_type = 'club'
     AND OLD.club_kind IN ('training_bjj','training_ofp','training_kick')
     AND (OLD.start_time < public._resident_activity_start()) IS DISTINCT FROM
         (NEW.start_time < public._resident_activity_start())
     AND (EXISTS (SELECT FROM public.schedule_participants sp
                   WHERE sp.schedule_id = OLD.id AND sp.attended_marked_at IS NOT NULL)
          OR EXISTS (SELECT FROM public.resident_reward_awards a WHERE a.schedule_id = OLD.id)) THEN
    RAISE EXCEPTION 'resident_activity_confirmed_event_cannot_cross_period' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_resident_protect_activity_start
BEFORE UPDATE OF start_time ON public.schedules
FOR EACH ROW EXECUTE FUNCTION public._resident_protect_activity_start();

CREATE VIEW public._resident_activity_visits WITH (security_invoker = true) AS
SELECT sp.user_id, s.id AS schedule_id, s.club_kind,
       public.club_week_start(s.start_time, s.week_anchor) AS credit_week
FROM public.schedule_participants sp
JOIN public.schedules s ON s.id = sp.schedule_id
WHERE sp.attended AND sp.attended_marked_at IS NOT NULL AND s.schedule_type = 'club'
  AND s.club_kind IN ('training_bjj','training_ofp','training_kick')
  AND s.start_time >= public._resident_activity_start();

CREATE VIEW public._resident_activity_full_weeks WITH (security_invoker = true) AS
SELECT user_id, credit_week
FROM public._resident_activity_visits
GROUP BY user_id, credit_week
HAVING count(DISTINCT club_kind) = 3;

-- Existing active weekly bonuses count if the eligible visits themselves form a full week.
-- New or corrected weekly bonuses carry their period in the existing audit history.
CREATE VIEW public._resident_activity_awards WITH (security_invoker = true) AS
SELECT a.*
FROM public.resident_reward_awards a
WHERE (a.award_kind = 'training' AND EXISTS (
  SELECT FROM public.schedules s WHERE s.id = a.schedule_id AND s.schedule_type = 'club'
    AND s.club_kind IN ('training_bjj','training_ofp','training_kick')
    AND s.start_time >= public._resident_activity_start()
))
OR (a.award_kind = 'week_full' AND (
  a.history @> '[{"resident_activity":true}]'
  OR (a.created_at >= public._resident_activity_start() AND EXISTS (
    SELECT FROM public._resident_activity_full_weeks w
    WHERE w.user_id = a.user_id AND w.credit_week = a.week_start
  ))
));

CREATE VIEW public._resident_activity_ranks WITH (security_invoker = true) AS
SELECT p.user_id, COALESCE(t.points, 0)::integer AS points,
       rank() OVER (ORDER BY COALESCE(t.points, 0) DESC)::integer AS position
FROM public.profiles p
LEFT JOIN (
  SELECT user_id, sum(points) AS points FROM public._resident_activity_awards
  WHERE status = 'active' GROUP BY user_id
) t ON t.user_id = p.user_id
WHERE p.participant_status = 'club_resident' AND p.approved;

CREATE FUNCTION public.get_resident_activity_rating_web()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT FROM public.profiles p
    WHERE p.user_id = v_uid AND p.participant_status = 'club_resident' AND p.approved)
  THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  RETURN (
    WITH entries AS MATERIALIZED (SELECT * FROM public._resident_activity_ranks)
    SELECT jsonb_build_object(
      'ok', true, 'activity_start', public._resident_activity_start(),
      'my_position', (SELECT position FROM entries WHERE user_id = v_uid),
      'entries', COALESCE(jsonb_agg(jsonb_build_object(
        'user_id', r.user_id, 'display_name', public.mask_participant_name(
          NULLIF(trim(concat_ws(' ', p.first_name, p.last_name)), '')),
        'total_points', r.points, 'position', r.position, 'is_me', r.user_id = v_uid
      ) ORDER BY r.position, r.user_id), '[]'::jsonb)
    )
    FROM entries r JOIN public.profiles p ON p.user_id = r.user_id
  );
END;
$$;

CREATE FUNCTION public.get_resident_activity_rewards_web()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT FROM public.profiles p
    WHERE p.user_id = v_uid AND p.participant_status = 'club_resident' AND p.approved)
  THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  RETURN jsonb_build_object('ok', true, 'awards', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', a.id, 'award_kind', a.award_kind, 'week_start', a.week_start,
      'title', s.title, 'status', a.status,
      'history', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'at', h->'at', 'points', h->'points', 'coins', h->'coins'
      ) ORDER BY n DESC), '[]'::jsonb) FROM jsonb_array_elements(a.history) WITH ORDINALITY AS entry(h, n))
    ) ORDER BY a.updated_at DESC, a.id), '[]'::jsonb)
    FROM (SELECT * FROM public._resident_activity_awards
          WHERE user_id = v_uid ORDER BY updated_at DESC, id LIMIT 50) a
    LEFT JOIN public.schedules s ON s.id = a.schedule_id
  ));
END;
$$;

CREATE FUNCTION public.get_resident_activity_dashboard_web()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current_week date := public.club_week_start(now(), NULL);
  v_totals jsonb;
  v_full_weeks date[];
  v_week date;
  v_streak integer := 0;
  v_awards jsonb;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT FROM public.profiles p
    WHERE p.user_id = v_uid AND p.participant_status = 'club_resident' AND p.approved)
  THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  SELECT jsonb_build_object(
    'total', count(*),
    'training_bjj', count(*) FILTER (WHERE club_kind = 'training_bjj'),
    'training_ofp', count(*) FILTER (WHERE club_kind = 'training_ofp'),
    'training_kick', count(*) FILTER (WHERE club_kind = 'training_kick')
  ) INTO v_totals FROM public._resident_activity_visits WHERE user_id = v_uid;

  v_full_weeks := ARRAY(SELECT credit_week FROM public._resident_activity_full_weeks WHERE user_id = v_uid);
  v_week := CASE WHEN v_current_week = ANY(v_full_weeks) THEN v_current_week ELSE v_current_week - 7 END;
  WHILE v_week = ANY(v_full_weeks) LOOP
    v_streak := v_streak + 1;
    v_week := v_week - 7;
  END LOOP;

  SELECT jsonb_build_object(
    'training_count', count(*) FILTER (WHERE award_kind = 'training'),
    'week_points', COALESCE(sum(points) FILTER (WHERE award_kind = 'week_full'), 0),
    'week_coins', COALESCE(sum(coins) FILTER (WHERE award_kind = 'week_full'), 0)
  ) INTO v_awards FROM public._resident_activity_awards WHERE user_id = v_uid AND status = 'active';

  RETURN (SELECT jsonb_build_object(
    'ok', true, 'activity_start', public._resident_activity_start(),
    'points', r.points, 'rank', r.position,
    'balance', public.get_user_coin_balance(v_uid),
    'totals', v_totals, 'streak', v_streak, 'full_weeks', cardinality(v_full_weeks), 'awards', v_awards,
    'goal_id', (SELECT reward_id FROM public.resident_reward_goals WHERE user_id = v_uid),
    'catalog', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'title', title, 'cost', cost_coins, 'imageUrl', image_url, 'condition', description
      ) ORDER BY sort_order, id), '[]'::jsonb)
      FROM public.rewards WHERE is_active AND COALESCE(stock, 1) > 0
    )
  ) FROM public._resident_activity_ranks r WHERE r.user_id = v_uid);
END;
$$;

CREATE FUNCTION public.get_resident_activity_schedule_history_web()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT FROM public.profiles p
    WHERE p.user_id = v_uid AND p.participant_status = 'club_resident' AND p.approved)
  THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  RETURN jsonb_build_object('ok', true, 'now', now(), 'activity_start', public._resident_activity_start(),
    'events', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', s.id, 'title', s.title, 'start_time', s.start_time, 'end_time', s.end_time,
        'location', s.location, 'description', s.description, 'is_active', s.is_active,
        'club_kind', s.club_kind, 'schedule_type', s.schedule_type, 'booking_mode', s.booking_mode,
        'registered', sp.id IS NOT NULL, 'attended', COALESCE(sp.attended, false),
        'self_marked_at', sp.self_marked_at, 'attended_marked_at', sp.attended_marked_at,
        'points_awarded', a.points
      ) ORDER BY s.start_time DESC, s.id), '[]'::jsonb)
      FROM public.schedules s
      LEFT JOIN public.schedule_participants sp ON sp.schedule_id = s.id AND sp.user_id = v_uid
      LEFT JOIN public._resident_activity_awards a ON a.schedule_id = s.id AND a.user_id = v_uid
        AND a.award_kind = 'training' AND a.status = 'active'
      WHERE s.schedule_type = 'club' AND s.start_time >= now() - interval '12 weeks'
        AND (s.start_time <= now() OR (s.is_active AND s.start_time < now() + interval '90 days'
          AND (sp.self_marked_at IS NOT NULL OR sp.attended_marked_at IS NOT NULL)))
        AND (s.is_active OR sp.self_marked_at IS NOT NULL OR sp.attended_marked_at IS NOT NULL)
    ));
END;
$$;

REVOKE ALL ON FUNCTION public._resident_activity_start(), public._resident_protect_activity_start()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON public._resident_activity_visits, public._resident_activity_full_weeks,
  public._resident_activity_awards, public._resident_activity_ranks FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.get_resident_activity_dashboard_web(), public.get_resident_activity_rating_web(),
  public.get_resident_activity_rewards_web(), public.get_resident_activity_schedule_history_web()
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_resident_activity_dashboard_web(), public.get_resident_activity_rating_web(),
  public.get_resident_activity_rewards_web(), public.get_resident_activity_schedule_history_web() TO authenticated;

COMMIT;
