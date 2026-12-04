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
