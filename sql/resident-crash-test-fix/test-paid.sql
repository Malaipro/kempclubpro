-- Run only against an isolated fixture with paid_event_save and PR #22 installed.
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('test.uid','00000000-0000-0000-0000-000000000006',true);

DO $$
DECLARE
  v_id uuid;
  v_case record;
  v_mode text;
BEGIN
  FOR v_case IN SELECT * FROM (VALUES
    ('Встреча клуба','club_meeting'), ('Баня','banya'),
    ('Спортивное мероприятие','sport'), ('Визит к резиденту','excursion'),
    ('Лекции','lecture'), ('Мастермайнд','mastermind'),
    ('Краш-тест','crash_test'), ('Мастер-класс','other'), ('БЖЖ',NULL)
  ) AS t(title,kind) LOOP
    v_id := (public.paid_event_save(NULL,v_case.title,NULL,now()+interval '1 day',now()+interval '25 hours',
      'Локальный зал',NULL,NULL,'paid',1000,400,600,20,120,NULL,NULL,'https://example.test/pay')->>'schedule_id')::uuid;
    IF NOT EXISTS (
      SELECT FROM public.schedules WHERE id=v_id AND club_kind IS NOT DISTINCT FROM v_case.kind
        AND booking_mode='paid' AND price_total_rub=1000 AND prepay_rub=400 AND cash_rub=600
        AND max_participants=20 AND payment_window_minutes=120
    ) THEN RAISE EXCEPTION 'Paid settings or classification mismatch: %',v_case.title; END IF;
  END LOOP;
  -- Same form and event, switching payment off and changing the type.
  v_mode := public.paid_event_save(v_id,'Краш-тест',NULL,now()+interval '1 day',now()+interval '25 hours',
    'Локальный зал',NULL,NULL,'free',NULL,NULL,NULL,NULL,120,NULL,NULL,NULL)->>'ok';
  IF v_mode IS DISTINCT FROM 'true' OR NOT EXISTS (
    SELECT FROM public.schedules WHERE id=v_id AND booking_mode='free' AND club_kind='crash_test'
  ) THEN RAISE EXCEPTION 'Paid-to-free type change was lost'; END IF;
END;
$$;

-- Exercise transitions through the same atomic RPC used by the schedule form.
DO $$
DECLARE
  v_id uuid;
  v_case record;
  v_start timestamptz := now()+interval '1 day';
  v_end timestamptz := v_start+interval '1 hour';
  v_expected_week date := date_trunc('week',v_start AT TIME ZONE 'Europe/Moscow')::date;
  v_result jsonb;
BEGIN
  FOR v_case IN SELECT * FROM (VALUES
    ('Краш-тест','paid','BJJ','paid',NULL),
    ('Краш-тест','paid','БЖЖ','free','training_bjj'),
    ('БЖЖ','free','Краш-тест','paid','crash_test'),
    ('Краш-тест','paid','Краш-тест','paid','crash_test'),
    ('Баня','paid','ОФП','paid',NULL)
  ) AS t(old_title,old_mode,new_title,new_mode,new_kind) LOOP
    v_id := (public.paid_event_save(NULL,v_case.old_title,NULL,v_start,v_end,
      'Локальный зал',NULL,NULL,v_case.old_mode,1000,400,600,20,120,NULL,NULL,NULL)->>'schedule_id')::uuid;
    v_result := public.paid_event_save(v_id,v_case.new_title,'Новая тема',v_start,v_end,
      'Локальный зал',NULL,NULL,v_case.new_mode,1200,400,800,18,90,NULL,NULL,NULL);
    IF v_result->>'ok' IS DISTINCT FROM 'true' OR NOT EXISTS (
      SELECT FROM public.schedules WHERE id=v_id AND title=v_case.new_title AND activity_type=v_case.new_title
        AND booking_mode=v_case.new_mode AND club_kind IS NOT DISTINCT FROM v_case.new_kind
        AND description='Новая тема'
        AND (v_case.new_mode='free' OR (price_total_rub=1200 AND prepay_rub=400 AND cash_rub=800
          AND max_participants=18 AND payment_window_minutes=90))
        AND (v_case.new_kind IS DISTINCT FROM 'training_bjj' OR week_anchor=v_expected_week)
        AND (v_case.new_kind IS NOT NULL OR week_anchor IS NULL)
    ) THEN
      RAISE EXCEPTION 'Unexpected classification or settings: % (%) -> % (%)',
        v_case.old_title,v_case.old_mode,v_case.new_title,v_case.new_mode;
    END IF;
  END LOOP;

  v_id := (public.paid_event_save(NULL,'Краш-тест',NULL,v_start,v_end,
    'Локальный зал',NULL,NULL,'paid',1000,400,600,20,120,NULL,NULL,NULL)->>'schedule_id')::uuid;
  v_result := public.founder_set_event_kind(v_id,'other');
  IF v_result->>'ok' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Cannot seed explicit classification: %',v_result; END IF;
  v_result := public.paid_event_save(v_id,'Краш-тест','Новая тема',v_start,v_end,
    'Локальный зал',NULL,NULL,'paid',1200,400,800,18,90,NULL,NULL,NULL);
  IF v_result->>'ok' IS DISTINCT FROM 'true' OR NOT EXISTS (
    SELECT FROM public.schedules WHERE id=v_id AND club_kind='other' AND description='Новая тема'
  ) THEN RAISE EXCEPTION 'Edit without activity change overwrote explicit classification'; END IF;
END;
$$;

-- The fixture supplies the participant row. Attendance and the resulting award
-- are confirmed by the actual founder RPC before attempting the edit.
DO $$
DECLARE
  v_id uuid;
  v_user constant uuid := '00000000-0000-0000-0000-000000000001';
  v_start timestamptz := now()-interval '1 minute';
  v_result jsonb;
BEGIN
  v_id := (public.paid_event_save(NULL,'Краш-тест',NULL,v_start,v_start+interval '1 hour',
    'Локальный зал',NULL,NULL,'paid',1000,400,600,20,120,NULL,NULL,NULL)->>'schedule_id')::uuid;
  INSERT INTO public.schedule_participants(schedule_id,user_id) VALUES (v_id,v_user);
  v_result := public.founder_confirm_attendance(v_id,jsonb_build_array(jsonb_build_object('user_id',v_user,'attended',true)));
  IF v_result #>> '{awards,0,points_delta}' IS DISTINCT FROM '20'
     OR v_result #>> '{awards,0,coins_delta}' IS DISTINCT FROM '30' THEN
    RAISE EXCEPTION 'Expected confirmed crash test reward, got %',v_result;
  END IF;

  BEGIN
    PERFORM public.paid_event_save(v_id,'BJJ',NULL,v_start,v_start+interval '1 hour',
      'Локальный зал',NULL,NULL,'paid',1200,400,800,18,90,NULL,NULL,NULL);
    RAISE EXCEPTION 'Confirmed crash test was reclassified';
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM NOT LIKE 'event_has_confirmed_attendance:%' THEN RAISE; END IF;
  END;
  IF NOT EXISTS (SELECT FROM public.schedules WHERE id=v_id AND title='Краш-тест'
                AND club_kind='crash_test' AND booking_mode='paid' AND price_total_rub=1000
                AND max_participants=20 AND payment_window_minutes=120) THEN
    RAISE EXCEPTION 'Rejected edit changed the event or payment settings';
  END IF;
END;
$$;

RESET ROLE;
DO $$
DECLARE v_rate record;
BEGIN
  FOR v_rate IN SELECT * FROM (VALUES
    ('club_meeting',10,15), ('banya',10,15), ('sport',10,15), ('excursion',10,15),
    ('lecture',10,0), ('mastermind',5,0), ('crash_test',20,30)
  ) AS t(kind,points,coins) LOOP
    IF NOT EXISTS (SELECT FROM public._resident_club_event_rate(v_rate.kind) r
                   WHERE r.points=v_rate.points AND r.coins=v_rate.coins)
    THEN RAISE EXCEPTION 'Unexpected rate for %',v_rate.kind; END IF;
  END LOOP;
  IF EXISTS (SELECT FROM public._resident_club_event_rate('other')) THEN
    RAISE EXCEPTION 'Unexpected award for unclassified club activities';
  END IF;
END;
$$;
ROLLBACK;
