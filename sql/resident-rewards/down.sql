-- ============================================================================
-- sql/resident-rewards/down.sql — откат resident-rewards (FAIL-CLOSED,
-- история сохраняется; TRUNCATE реестра НЕ требуется).
--
-- Принципы отката:
--   * Активные (необращённые) награды блокируют откат: их коины уже выданы,
--     а реестр — единственная сверка. Сначала выполните
--     down-compensate.sql — он обращает активные награды компенсирующими
--     записями coin_transactions (модель coin-операций та же: новый
--     source_id каждой операции, tx_id в history) и фиксирует это в
--     истории наград. Компенсация коинов задокументирована там отдельно.
--   * После компенсации реестр НЕ удаляется и НЕ очищается: таблица
--     resident_reward_awards остаётся как архив истории начислений и
--     корректировок (RLS и индексы сохраняются). Удаляются только функции.
--   * Записи coin_transactions — append-only журнал, не удаляются.
--
-- Восстанавливает версии функций из:
--   * main:sql/resident-checkins/up.sql (founder_confirm_attendance);
--   * sql/resident-checkins-request/up.sql (get_resident_checkins_web);
--   * sql/web-app-resident.sql (get_resident_rating_web — ИСПРАВЛЕННАЯ
--     сборка: позиция вычисляется в том же операторе, что и CTE ranked;
--     прежняя двухоператорная версия обращалась к CTE вне области видимости).
-- ============================================================================
BEGIN;

DO $$
DECLARE
  v_active integer;
BEGIN
  SELECT count(*) INTO v_active
    FROM public.resident_reward_awards
   WHERE status = 'active';
  IF v_active > 0 THEN
    RAISE EXCEPTION 'down.sql отказ: resident_reward_awards содержит % АКТИВНЫХ наград с некомпенсированными начислениями. '
      'Сначала примените down-compensate.sql (обращение с компенсирующими coin-операциями), затем повторите откат. '
      'История реестра удаляться не будет.', v_active;
  END IF;
END $$;

-- Функции механики снимаются; реестр наград остаётся архивом истории.
DROP TRIGGER IF EXISTS trg_resident_protect_confirmed_event ON public.schedules;
DROP FUNCTION IF EXISTS public._resident_protect_confirmed_event();
DROP FUNCTION IF EXISTS public.get_resident_rewards_web();
DROP FUNCTION IF EXISTS public.founder_cancel_event_web(uuid);
DROP FUNCTION IF EXISTS public._resident_apply_training_award(uuid, uuid, boolean, uuid);
DROP FUNCTION IF EXISTS public._resident_week_coin_op(uuid, integer, text, uuid, uuid);

-- founder_confirm_attendance — версия resident-checkins (без начислений).
CREATE OR REPLACE FUNCTION public.founder_confirm_attendance(p_schedule_id uuid, p_marks jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_event public.schedules%ROWTYPE;
  v_mark jsonb;
  v_updated int := 0;
  v_skipped int := 0;
  v_n int;
BEGIN
  IF NOT public.is_kemp_founder(v_uid) THEN RETURN jsonb_build_object('ok',false,'error','forbidden'); END IF;
  SELECT * INTO v_event FROM public.schedules WHERE id = p_schedule_id FOR UPDATE;
  IF NOT FOUND OR v_event.schedule_type <> 'club' THEN RETURN jsonb_build_object('ok',false,'error','not_club_event'); END IF;
  IF v_event.start_time > now() THEN RETURN jsonb_build_object('ok',false,'error','event_not_started'); END IF;
  IF p_marks IS NULL OR jsonb_typeof(p_marks) <> 'array' THEN RETURN jsonb_build_object('ok',false,'error','invalid_marks'); END IF;
  FOR v_mark IN SELECT * FROM jsonb_array_elements(p_marks) LOOP
    IF jsonb_typeof(v_mark->'attended') <> 'boolean' OR NOT (v_mark ? 'user_id') THEN
      v_skipped := v_skipped + 1; CONTINUE;
    END IF;
    UPDATE public.schedule_participants sp SET
      attendance_history = sp.attendance_history || jsonb_build_array(jsonb_build_object(
        'at', now(), 'by', v_uid,
        'from', CASE WHEN sp.attended_marked_at IS NULL THEN NULL ELSE sp.attended END,
        'to', (v_mark->>'attended')::boolean)),
      attended = (v_mark->>'attended')::boolean,
      attended_marked_at = now(),
      attended_marked_by = v_uid
    WHERE sp.schedule_id = p_schedule_id AND sp.user_id = (v_mark->>'user_id')::uuid
      AND (sp.attended_marked_at IS NULL OR sp.attended IS DISTINCT FROM (v_mark->>'attended')::boolean);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    IF v_n = 0 THEN v_skipped := v_skipped + 1; ELSE v_updated := v_updated + 1; END IF;
  END LOOP;
  RETURN jsonb_build_object('ok',true,'updated',v_updated,'skipped',v_skipped);
END $$;

REVOKE ALL ON FUNCTION public.founder_confirm_attendance(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.founder_confirm_attendance(uuid, jsonb) TO authenticated;

-- founder_set_event_kind — базовая версия resident-checkins (без защиты).
CREATE OR REPLACE FUNCTION public.founder_set_event_kind(p_schedule_id uuid, p_club_kind text, p_week_anchor date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_kemp_founder(auth.uid()) THEN RETURN jsonb_build_object('ok',false,'error','forbidden'); END IF;
  UPDATE public.schedules SET club_kind = NULLIF(p_club_kind,''), week_anchor = COALESCE(p_week_anchor, week_anchor, public.club_week_start(start_time, NULL))
   WHERE id = p_schedule_id AND schedule_type = 'club';
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','not_club_event'); END IF;
  RETURN jsonb_build_object('ok',true);
END $$;

-- get_resident_checkins_web — версия resident-checkins-request (только активные).
CREATE OR REPLACE FUNCTION public.get_resident_checkins_web(p_weeks integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_from timestamptz := now() - make_interval(weeks => LEAST(GREATEST(COALESCE(p_weeks,12),1),52));
BEGIN
  IF v_uid IS NULL THEN RETURN jsonb_build_object('ok',false,'error','not_authenticated'); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id=v_uid AND participant_status='club_resident' AND approved=true) THEN RETURN jsonb_build_object('ok',false,'error','not_resident'); END IF;
  RETURN jsonb_build_object(
    'ok', true,
    'now', now(),
    'current_week', public.club_week_start(now(), NULL),
    'events', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'schedule_id', s.id,
        'title', s.activity_type,
        'theme', NULLIF(trim(split_part(COALESCE(s.description,''),'|||',1)),''),
        'start_time', s.start_time,
        'club_kind', s.club_kind,
        'week_start', public.club_week_start(s.start_time, s.week_anchor),
        'registered', sp.id IS NOT NULL,
        'booking_mode', s.booking_mode,
        'schedule_type', s.schedule_type,
        'is_active', s.is_active,
        'attended', COALESCE(sp.attended,false),
        'self_marked_at', sp.self_marked_at,
        'attended_marked_at', sp.attended_marked_at,
        'booking_id', pb.id,
        'booking_status', CASE WHEN sp.id IS NOT NULL AND pb.id IS NULL THEN 'registered' ELSE pb.booking_status END
      ) ORDER BY s.start_time DESC)
      FROM public.schedules s
      LEFT JOIN public.schedule_participants sp ON sp.schedule_id = s.id AND sp.user_id = v_uid
      LEFT JOIN LATERAL (
        SELECT b.id,b.booking_status FROM public.paid_bookings b
        WHERE b.schedule_id=s.id AND b.user_id=v_uid
        ORDER BY b.created_at DESC,b.id DESC LIMIT 1
      ) pb ON true
      WHERE s.schedule_type = 'club' AND s.is_active
        AND s.start_time >= v_from AND s.start_time <= now() + interval '14 days'
        AND (sp.id IS NOT NULL OR pb.id IS NOT NULL OR s.club_kind IN ('training_bjj','training_ofp','training_kick'))
    ), '[]'::jsonb)
  );
END $function$;

REVOKE ALL ON FUNCTION public.get_resident_checkins_web(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_resident_checkins_web(integer) TO authenticated;

-- get_resident_rating_web — версия web-app-resident (только leaderboard).
-- Позиция вычисляется скалярным подзапросом в том же операторе, что и CTE
-- ranked: CTE не виден за пределами своего оператора.
CREATE OR REPLACE FUNCTION public.get_resident_rating_web()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_entries jsonb;
  v_my_position int;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  WITH ranked AS (
    SELECT l.user_id,
           l.total_points,
           ROW_NUMBER() OVER (ORDER BY l.total_points DESC) AS pos
      FROM leaderboard l
      JOIN profiles p ON p.user_id = l.user_id
     WHERE p.participant_status = 'club_resident'
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'user_id', r.user_id,
           'display_name', mask_participant_name(trim(pr.first_name || ' ' || pr.last_name)),
           'total_points', r.total_points,
           'position', r.pos,
           'is_me', r.user_id = v_uid
         ) ORDER BY r.pos), '[]'::jsonb),
         (SELECT r2.pos FROM ranked AS r2 WHERE r2.user_id = v_uid)
    INTO v_entries, v_my_position
    FROM ranked r
    JOIN profiles pr ON pr.user_id = r.user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'entries', v_entries,
    'my_position', v_my_position
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_resident_rating_web() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_resident_rating_web() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_resident_rating_web() TO service_role;

-- Правило resident_week_full оставляем в coin_rules (is_active можно снять
-- вручную при отказе от механики): удаление правила потеряло бы связь
-- исторических coin_transactions.rule_id.
UPDATE public.coin_rules SET is_active = false, updated_at = now() WHERE code = 'resident_week_full';

COMMIT;
