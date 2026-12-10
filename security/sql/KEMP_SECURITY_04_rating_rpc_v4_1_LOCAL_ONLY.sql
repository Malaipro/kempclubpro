-- KEMP-SECURITY-04 / v4.1 NULL GUARD / DRAFT / LOCAL ONLY / 2026-12-09
-- Source metadata: KEMP Supabase project wfjvjvbjjxcgkaolkgdq, read-only verified.
-- This is a separate new RPC; no changes to existing functions or RLS.
-- Requires isolated local synthetic testing and approval BEFORE any production change.
BEGIN;

CREATE OR REPLACE FUNCTION public.get_kemp_private_leaderboard()
RETURNS TABLE(display_name text, rank_position bigint, total_points integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_status public.participant_status_type;
  v_stream uuid;
BEGIN
  -- A signed-in PostgreSQL role alone is not adequate authorization.
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT p.participant_status, p.current_stream_id
    INTO v_status, v_stream
  FROM public.profiles AS p
  WHERE p.user_id = v_caller
    AND p.approved IS TRUE
  LIMIT 1;

  IF NOT FOUND OR v_status IS NULL OR v_status NOT IN ('intensive_active', 'club_resident') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  IF v_status = 'intensive_active' AND v_stream IS NULL THEN
    RAISE EXCEPTION 'No current stream' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH eligible AS (
    SELECT
      -- Return only an explicitly chosen display name; no user_id or detail columns.
      COALESCE(NULLIF(BTRIM(p.display_name), ''), 'Участник')::text AS name,
      COALESCE(p.total_points, 0)::integer AS score,
      p.user_id AS internal_sort_key
    FROM public.profiles AS p
    WHERE p.approved IS TRUE
      AND COALESCE(p.leaderboard_visible, true) = true
      AND COALESCE(p.profile_private, false) = false
      AND (
        (v_status = 'club_resident' AND p.participant_status = 'club_resident')
        OR
        (v_status = 'intensive_active'
         AND p.participant_status = 'intensive_active'
         AND p.current_stream_id = v_stream)
      )
  )
  SELECT e.name,
         ROW_NUMBER() OVER (ORDER BY e.score DESC, e.internal_sort_key ASC)::bigint,
         e.score
  FROM eligible AS e
  ORDER BY e.score DESC, e.internal_sort_key ASC
  LIMIT 100;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_kemp_private_leaderboard() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_kemp_private_leaderboard() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_kemp_private_leaderboard() TO authenticated, service_role;

COMMIT;
