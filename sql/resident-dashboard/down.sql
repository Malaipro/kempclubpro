-- After reverting the frontend. Preserve selections for a later re-enable.
BEGIN;
DROP TRIGGER trg_resident_classify_club_training ON public.schedules;
DROP FUNCTION public._resident_classify_club_training();
DROP FUNCTION public.get_resident_dashboard_web();
DROP FUNCTION public.get_resident_schedule_history_web();
DROP FUNCTION public.set_resident_goal_web(uuid);
COMMIT;
