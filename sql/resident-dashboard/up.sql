-- Prepared for local verification. Hosted execution requires separate approval.
BEGIN;

-- Both direct writes and paid_event_save pass through schedules in the same
-- transaction. Run before Kimi's confirmed-attendance protection trigger.
CREATE FUNCTION public._resident_classify_club_training()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_kind text;
BEGIN
  IF NEW.schedule_type <> 'club' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.title IS NOT DISTINCT FROM OLD.title
       AND NEW.activity_type IS NOT DISTINCT FROM OLD.activity_type
       AND NEW.start_time IS NOT DISTINCT FROM OLD.start_time
       AND NEW.booking_mode IS NOT DISTINCT FROM OLD.booking_mode
       AND (NEW.club_kind IS NOT NULL OR NEW.booking_mode <> 'free') THEN RETURN NEW; END IF;
  END IF;

  IF NEW.booking_mode = 'free' THEN
    v_kind := COALESCE(public.club_recurring_training_kind(NEW.activity_type),
                       public.club_recurring_training_kind(NEW.title));
  END IF;

  IF v_kind IS NOT NULL AND NEW.club_kind IS NULL THEN
    NEW.club_kind := v_kind;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Preserve explicit founder classifications on edits unrelated to type.
    IF NEW.club_kind IS NOT DISTINCT FROM OLD.club_kind AND (
      NEW.activity_type IS DISTINCT FROM OLD.activity_type OR
      NEW.booking_mode IS DISTINCT FROM OLD.booking_mode
    ) AND (v_kind IS NOT NULL OR OLD.club_kind = COALESCE(public.club_recurring_training_kind(OLD.activity_type),
                                                          public.club_recurring_training_kind(OLD.title))) THEN
      NEW.club_kind := v_kind;
    END IF;
  END IF;

  IF NEW.club_kind IN ('training_bjj','training_ofp','training_kick') AND NEW.week_anchor IS NULL THEN
    IF TG_OP = 'UPDATE' AND OLD.booking_mode = 'free' AND (
      OLD.club_kind IN ('training_bjj','training_ofp','training_kick') OR
      public.club_recurring_training_kind(OLD.activity_type) IS NOT NULL OR
      public.club_recurring_training_kind(OLD.title) IS NOT NULL
    ) THEN
      NEW.week_anchor := public.club_week_start(OLD.start_time, OLD.week_anchor);
    ELSE
      NEW.week_anchor := public.club_week_start(NEW.start_time, NULL);
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public._resident_classify_club_training() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_resident_classify_club_training
BEFORE INSERT OR UPDATE OF title, activity_type, start_time, booking_mode ON public.schedules
FOR EACH ROW EXECUTE FUNCTION public._resident_classify_club_training();

CREATE TABLE IF NOT EXISTS public.resident_reward_goals (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reward_id uuid NOT NULL REFERENCES public.rewards(id) ON DELETE CASCADE
);
ALTER TABLE public.resident_reward_goals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.resident_reward_goals FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.set_resident_goal_web(p_reward_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = v_uid AND participant_status = 'club_resident' AND approved
  ) THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  IF p_reward_id IS NULL THEN
    DELETE FROM public.resident_reward_goals WHERE user_id = v_uid;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM public.rewards WHERE id = p_reward_id AND is_active AND COALESCE(stock, 1) > 0) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'reward_unavailable');
    END IF;
    INSERT INTO public.resident_reward_goals (user_id, reward_id) VALUES (v_uid, p_reward_id)
    ON CONFLICT (user_id) DO UPDATE SET reward_id = EXCLUDED.reward_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'reward_id', p_reward_id);
END;
$$;

CREATE FUNCTION public.get_resident_dashboard_web()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current_week date := public.club_week_start(now(), NULL);
  v_totals jsonb;
  v_full_weeks date[];
  v_week date;
  v_streak integer := 0;
  v_rewards jsonb;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = v_uid AND participant_status = 'club_resident' AND approved
  ) THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;

  WITH visits AS (
    SELECT s.club_kind, public.club_week_start(s.start_time, s.week_anchor) AS credit_week
    FROM public.schedule_participants sp JOIN public.schedules s ON s.id = sp.schedule_id
    WHERE sp.user_id = v_uid AND sp.attended AND sp.attended_marked_at IS NOT NULL
      AND s.schedule_type = 'club' AND s.club_kind IN ('training_bjj','training_ofp','training_kick')
  )
  SELECT jsonb_build_object(
    'total', count(*),
    'training_bjj', count(*) FILTER (WHERE club_kind = 'training_bjj'),
    'training_ofp', count(*) FILTER (WHERE club_kind = 'training_ofp'),
    'training_kick', count(*) FILTER (WHERE club_kind = 'training_kick')
  ), ARRAY(SELECT credit_week FROM visits GROUP BY credit_week HAVING count(DISTINCT club_kind) = 3)
  INTO v_totals, v_full_weeks FROM visits;

  v_week := CASE WHEN v_current_week = ANY(v_full_weeks) THEN v_current_week ELSE v_current_week - 7 END;
  WHILE v_week = ANY(v_full_weeks) LOOP
    v_streak := v_streak + 1;
    v_week := v_week - 7;
  END LOOP;

  v_rewards := public.get_resident_rewards_web();
  RETURN jsonb_build_object(
    'ok', true,
    'points', v_rewards->'points_total',
    'intensive_points', COALESCE((SELECT total_points FROM public.leaderboard WHERE user_id = v_uid), 0),
    'balance', public.get_user_coin_balance(v_uid),
    'rank', public.get_resident_rating_web()->'my_position',
    'totals', v_totals,
    'streak', v_streak,
    'goal_id', (SELECT reward_id FROM public.resident_reward_goals WHERE user_id = v_uid),
    'catalog', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'title', title, 'cost', cost_coins, 'imageUrl', image_url,
        'condition', description
      ) ORDER BY sort_order, id), '[]'::jsonb)
      FROM public.rewards WHERE is_active AND COALESCE(stock, 1) > 0
    )
  );
END;
$$;

-- Past club events and the caller's own attendance only. Upcoming booking
-- continues to use the existing schedule and paid-booking APIs.
CREATE FUNCTION public.get_resident_schedule_history_web()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE user_id = v_uid AND participant_status = 'club_resident' AND approved
  ) THEN RETURN jsonb_build_object('ok', false, 'error', 'not_resident'); END IF;
  RETURN jsonb_build_object('ok', true, 'now', now(), 'events', (
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', s.id, 'title', s.title, 'start_time', s.start_time, 'end_time', s.end_time,
      'location', s.location, 'description', s.description, 'is_active', s.is_active,
      'club_kind', s.club_kind, 'attended', COALESCE(sp.attended, false),
      'self_marked_at', sp.self_marked_at, 'attended_marked_at', sp.attended_marked_at
    ) ORDER BY s.start_time DESC, s.id), '[]'::jsonb)
    FROM public.schedules s
    LEFT JOIN public.schedule_participants sp ON sp.schedule_id = s.id AND sp.user_id = v_uid
    WHERE s.schedule_type = 'club' AND s.start_time <= now() AND s.start_time >= now() - interval '12 weeks'
      AND (s.is_active OR sp.self_marked_at IS NOT NULL OR sp.attended_marked_at IS NOT NULL)
  ));
END;
$$;

REVOKE ALL ON FUNCTION public.set_resident_goal_web(uuid), public.get_resident_dashboard_web(),
  public.get_resident_schedule_history_web() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_resident_goal_web(uuid), public.get_resident_dashboard_web(),
  public.get_resident_schedule_history_web() TO authenticated;

COMMIT;
