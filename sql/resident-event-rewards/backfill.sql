-- Execute only after separately reviewing backfill-preview.sql.
BEGIN;
SET LOCAL lock_timeout = '4s';
DO $$
DECLARE v_id uuid; v record; v_result jsonb; v_count int := 0;
BEGIN
  FOR v_id IN SELECT DISTINCT schedule_id FROM public._resident_club_event_backfill_candidates ORDER BY schedule_id LOOP
    PERFORM 1 FROM public.schedules WHERE id=v_id FOR UPDATE;
    -- Re-read under the same schedule lock as the founder confirmation RPC.
    FOR v IN SELECT * FROM public._resident_club_event_backfill_candidates
      WHERE schedule_id=v_id ORDER BY user_id LOOP
      v_result := public._resident_apply_club_event_award(v.schedule_id,v.user_id,true,v.confirmed_by,'backfill');
      IF (v_result->>'changed')::boolean THEN v_count := v_count+1; END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'Club event awards created: %',v_count;
END;
$$;
COMMIT;
