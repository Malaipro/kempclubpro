-- KEMP SECURITY — REVIEW ONLY
-- NOT APPROVED FOR PRODUCTION.
-- Source project: wfjvjvbjjxcgkaolkgdq
-- This file intentionally cannot execute.
BEGIN;

DO $release_safety$
BEGIN
  RAISE EXCEPTION
    'STOP: REVIEW ONLY. Release requires separate approval.';
END;
$release_safety$;

-- SOURCE: KEMP_SECURITY_04_rating_rpc_v4_1_LOCAL_ONLY.sql
-- KEMP-SECURITY-04 / v4.1 NULL GUARD / DRAFT / LOCAL ONLY / 2026-12-09
-- Source metadata: KEMP Supabase project wfjvjvbjjxcgkaolkgdq, read-only verified.
-- This is a separate new RPC; no changes to existing functions or RLS.
-- Requires isolated local synthetic testing and approval BEFORE any production change.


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





-- SOURCE: KEMP_SECURITY_05_RLS_LOCAL_ONLY.sql
-- KEMP-SECURITY-05
-- DRAFT / LOCAL TEST ONLY
-- Do not apply to production without approval.
--
-- Goal:
-- 1. Remove public access to participant data.
-- 2. Preserve own-data access.
-- 3. Preserve existing administrative/trainer policies.
-- 4. Read limited cross-user rankings via separate RPC v4.1.
--
-- Do not modify INSERT, UPDATE, DELETE policies.



DO $precheck$
DECLARE
  v_count integer;
BEGIN


  SELECT count(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND (
      (tablename = 'public_profiles'
       AND policyname = 'Public can read public profiles')
      OR
      (tablename = 'leaderboard'
       AND policyname IN (
         'Anon can view leaderboard via public_profiles',
         'Authenticated users can view public leaderboard entries'
       ))
      OR
      (tablename = 'cooper_test_results'
       AND policyname IN (
         'Public can view Cooper test results for club residents',
         'Public can view Cooper test results for intensive active partic',
         'Public can view verified Cooper test results for visible partic'
       ))
      OR
      (tablename = 'crash_tests'
       AND policyname = 'Public can view crash tests of approved participants')
      OR
      (tablename = 'user_totems'
       AND policyname = 'Public can view totems of approved participants')
    );

  IF v_count <> 8 THEN
    RAISE EXCEPTION
      'STOP: Expected 8 public policies, found %', v_count;
  END IF;

  IF to_regprocedure('public.get_kemp_private_leaderboard()')
     IS NULL THEN
    RAISE EXCEPTION 'STOP: private leaderboard RPC missing';
  END IF;

  IF to_regprocedure('public.is_admin(uuid)') IS NULL THEN
    RAISE EXCEPTION 'STOP: admin helper missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        (tablename = 'public_profiles'
         AND policyname = 'KEMP05 own or admin profiles')
        OR
        (tablename = 'leaderboard'
         AND policyname = 'KEMP05 own leaderboard')
      )
  ) THEN
    RAISE EXCEPTION 'STOP: KEMP05 policies already exist';
  END IF;
END
$precheck$;

-- PUBLIC PROFILES
DROP POLICY "Public can read public profiles"
ON public.public_profiles;

CREATE POLICY "KEMP05 own or admin profiles"
ON public.public_profiles
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.is_admin((SELECT auth.uid()))
);

-- LEADERBOARD
DROP POLICY "Anon can view leaderboard via public_profiles"
ON public.leaderboard;

DROP POLICY "Authenticated users can view public leaderboard entries"
ON public.leaderboard;

CREATE POLICY "KEMP05 own leaderboard"
ON public.leaderboard
FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));

-- COOPER TEST RESULTS
DROP POLICY "Public can view Cooper test results for club residents"
ON public.cooper_test_results;

DROP POLICY "Public can view Cooper test results for intensive active partic"
ON public.cooper_test_results;

DROP POLICY "Public can view verified Cooper test results for visible partic"
ON public.cooper_test_results;

-- CRASH TESTS
DROP POLICY "Public can view crash tests of approved participants"
ON public.crash_tests;

-- USER TOTEMS
DROP POLICY "Public can view totems of approved participants"
ON public.user_totems;

-- Existing owner, admin and trainer policies are preserved.





-- SOURCE: KEMP_SECURITY_06_RPC_REVOKE_DRAFT.sql
-- KEMP-SECURITY-06
-- DRAFT ONLY. NOT APPROVED FOR PRODUCTION.
-- Requires external Telegram integration compatibility check.
--
-- Security goal:
-- Restrict three legacy SECURITY DEFINER functions.
-- Preserve service_role access.



REVOKE ALL ON FUNCTION
  public.get_profile_for_user(text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
  public.get_rating_for_user(text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
  public.get_public_rating_breakdown(uuid[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.get_profile_for_user(text)
TO service_role;

GRANT EXECUTE ON FUNCTION
  public.get_rating_for_user(text)
TO service_role;

GRANT EXECUTE ON FUNCTION
  public.get_public_rating_breakdown(uuid[])
TO service_role;

-- Intentionally no COMMIT.
-- Deployment and rollback require separate approval.





-- Safety: no persistent changes.
ROLLBACK;
