-- Independent OFP rollback. Allowed only while the same corrected record remains unused.
BEGIN;
SET LOCAL lock_timeout = '4s';

DO $$
DECLARE
  -- Set to the exact id returned by the read-only preflight.
  v_expected_id constant uuid := NULL;
  v_event public.schedules%ROWTYPE;
BEGIN
  IF v_expected_id IS NULL THEN
    RAISE EXCEPTION 'Set the exact OFP schedule ID from the read-only preflight';
  END IF;
  SELECT * INTO STRICT v_event
  FROM public.schedules s
  WHERE s.schedule_type = 'club'
    AND s.start_time = timestamptz '2026-12-02 06:00:00 Europe/Moscow'
    AND ('ОФП' = s.title OR 'ОФП' = s.activity_type)
  FOR UPDATE;

  IF v_event.id <> v_expected_id OR v_event.booking_mode IS DISTINCT FROM 'free' OR v_event.is_active IS DISTINCT FROM true
     OR v_event.club_kind IS DISTINCT FROM 'training_ofp'
     OR v_event.week_anchor IS DISTINCT FROM public.club_week_start(v_event.start_time, NULL)
     OR EXISTS (SELECT FROM public.schedule_participants WHERE schedule_id = v_event.id)
     OR EXISTS (SELECT FROM public.resident_reward_awards WHERE schedule_id = v_event.id)
     OR EXISTS (SELECT FROM public.paid_bookings WHERE schedule_id = v_event.id)
     OR EXISTS (SELECT FROM public.club_recurring_occurrences WHERE schedule_id = v_event.id) THEN
    RAISE EXCEPTION 'OFP fixture differs from audited state. Stop and review the exact record';
  END IF;

  UPDATE public.schedules
  SET club_kind = NULL, week_anchor = NULL
  WHERE id = v_event.id;
END;
$$;

COMMIT;
