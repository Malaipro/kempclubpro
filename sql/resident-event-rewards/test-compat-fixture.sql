-- Reproduce the reported production contract: a BEFORE validator rejects a
-- club kind outside the existing allowlist, including club_meeting.
CREATE FUNCTION public.validate_schedule_club_kind()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.club_kind IS NOT NULL AND NEW.club_kind NOT IN (
    'training_bjj','training_ofp','training_kick','banya','sport','excursion',
    'lecture','mastermind','crash_test','other'
  ) THEN
    RAISE EXCEPTION 'invalid_club_kind' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_schedule_club_kind() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_schedule_club_kind() TO service_role;
CREATE TRIGGER validate_schedule_club_kind BEFORE INSERT OR UPDATE OF club_kind ON public.schedules
FOR EACH ROW EXECUTE FUNCTION public.validate_schedule_club_kind();

-- Some acceptance fixtures already contain the new kind so the original
-- regression tests can award it. Insert the fixture trigger after seeding.
DO $$
BEGIN
  BEGIN
    UPDATE public.schedules SET club_kind='club_meeting' WHERE id='77000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'Expected the original validator to reject club_meeting';
  EXCEPTION WHEN check_violation THEN
    PERFORM public.test_expect(SQLERRM='invalid_club_kind','baseline rejects the meeting kind');
  END;
END;
$$;
