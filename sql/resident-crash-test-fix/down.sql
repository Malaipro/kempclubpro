BEGIN;
SET LOCAL lock_timeout = '4s';
DROP TRIGGER a_resident_classify_club_event_form ON public.schedules;
DROP FUNCTION public._resident_classify_club_event_form();
COMMIT;
