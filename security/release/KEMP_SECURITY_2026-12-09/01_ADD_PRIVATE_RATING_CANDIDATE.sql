-- KEMP SECURITY / manual execution candidate / stage 01
-- SOURCE: 87c312243fd3511165690de20aca8aa6b9ba709a, tested review-only package.
-- TARGET: adult KEMP Supabase project wfjvjvbjjxcgkaolkgdq.
-- NOT APPROVED. NOT an automatic Supabase CLI migration.
-- Owner authorization + fresh external project/ref and schema verification required.
-- Only after authorization, insert the stage-specific SET LOCAL shown in RUNBOOK
-- immediately after BEGIN. This marker is an accidental-execution guard,
-- not an authorization or project identity check.
BEGIN;
DO $approval$
BEGIN
  IF current_setting('kemp.security_release_approved', true)
     IS DISTINCT FROM 'KEMP-SECURITY-2026-12-09/01' THEN
    RAISE EXCEPTION 'STOP: separate release authorization required';
  END IF;
END;
$approval$;

DO $precheck_add$
BEGIN
  IF to_regprocedure('public.get_kemp_private_leaderboard()') IS NOT NULL THEN
    RAISE EXCEPTION 'STOP: private rating RPC already exists';
  END IF;
END;
$precheck_add$;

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

DO $rpc_check$
BEGIN
  IF to_regprocedure('public.get_kemp_private_leaderboard()') IS NULL THEN
    RAISE EXCEPTION 'STOP: private rating RPC missing';
  END IF;
  IF has_function_privilege('anon', 'public.get_kemp_private_leaderboard()', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'public.get_kemp_private_leaderboard()', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.get_kemp_private_leaderboard()', 'EXECUTE')
    OR NOT EXISTS (
      SELECT 1 FROM pg_proc
      WHERE oid = 'public.get_kemp_private_leaderboard()'::regprocedure
        AND prosecdef
        AND strpos(prosrc, 'COALESCE(p.leaderboard_visible, true) = true') > 0
        AND strpos(prosrc, 'COALESCE(p.profile_private, false) = false') > 0
    ) THEN
    RAISE EXCEPTION 'STOP: private rating RPC contract mismatch';
  END IF;
END;
$rpc_check$;

COMMIT;
