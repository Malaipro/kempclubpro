-- Additive compatibility for the existing atomic paid-event save, which
-- has no club_kind argument. The free UI sends club_kind explicitly.
BEGIN;
SET LOCAL lock_timeout = '4s';
CREATE FUNCTION public._resident_classify_club_event_form()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE v_kind text;
BEGIN
  -- The paid-event RPC writes the selected activity into both fields.
  IF NEW.schedule_type IS DISTINCT FROM 'club' OR NEW.activity_type IS DISTINCT FROM NEW.title THEN
    RETURN NEW;
  END IF;
  IF TG_OP='UPDATE' THEN
    IF NEW.booking_mode IS DISTINCT FROM 'paid' AND OLD.booking_mode IS DISTINCT FROM 'paid' THEN RETURN NEW; END IF;
    IF NEW.club_kind IS DISTINCT FROM OLD.club_kind THEN RETURN NEW; END IF;
    IF NEW.title IS NOT DISTINCT FROM OLD.title THEN RETURN NEW; END IF;

    -- Clear the previous event kind when the form switches to a training.
    -- The following classifier assigns the kind and week only for free training.
    IF NEW.title IN ('BJJ', 'БЖЖ', 'ОФП', 'Кикбоксинг') THEN
      NEW.club_kind := NULL;
      RETURN NEW;
    END IF;
  ELSE
    IF NEW.booking_mode IS DISTINCT FROM 'paid' THEN RETURN NEW; END IF;
    IF NEW.club_kind IS NOT NULL THEN RETURN NEW; END IF;
  END IF;

  v_kind := CASE NEW.title
    WHEN 'Встреча клуба' THEN 'club_meeting'
    WHEN 'Баня' THEN 'banya'
    WHEN 'Спортивное мероприятие' THEN 'sport'
    WHEN 'Визит к резиденту' THEN 'excursion'
    WHEN 'Лекции' THEN 'lecture'
    WHEN 'Мастермайнд' THEN 'mastermind'
    WHEN 'Краш-тест' THEN 'crash_test'
    WHEN 'Совместный ужин' THEN 'other'
    WHEN 'Мастер-класс' THEN 'other'
    WHEN 'Выезд на природу' THEN 'other'
    WHEN 'Семейное мероприятие' THEN 'other'
    WHEN 'Выездное мероприятие' THEN 'other'
  END;

  IF v_kind IS NOT NULL THEN NEW.club_kind := v_kind; END IF;
  RETURN NEW;
END;
$$;

-- Runs before the existing training classifier and confirmed-event guard.
CREATE TRIGGER a_resident_classify_club_event_form
BEFORE INSERT OR UPDATE OF title, activity_type ON public.schedules
FOR EACH ROW EXECUTE FUNCTION public._resident_classify_club_event_form();
REVOKE ALL ON FUNCTION public._resident_classify_club_event_form() FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
