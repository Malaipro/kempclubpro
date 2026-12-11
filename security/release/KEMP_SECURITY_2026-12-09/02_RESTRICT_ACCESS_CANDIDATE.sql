-- KEMP SECURITY / manual execution candidate / stage 02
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
     IS DISTINCT FROM 'KEMP-SECURITY-2026-12-09/02' THEN
    RAISE EXCEPTION 'STOP: separate release authorization required';
  END IF;
END;
$approval$;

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

DO $postcheck$
DECLARE f regprocedure;
BEGIN
  IF (
    SELECT count(*) FROM pg_policies
    WHERE schemaname = 'public'
      AND cmd = 'SELECT'
      AND ((tablename = 'public_profiles' AND policyname = 'KEMP05 own or admin profiles')
        OR (tablename = 'leaderboard' AND policyname = 'KEMP05 own leaderboard'))
  ) <> 2 THEN
    RAISE EXCEPTION 'STOP: replacement policies missing';
  END IF;
  FOREACH f IN ARRAY ARRAY[
    'public.get_profile_for_user(text)'::regprocedure,
    'public.get_rating_for_user(text)'::regprocedure,
    'public.get_public_rating_breakdown(uuid[])'::regprocedure
  ] LOOP
    IF has_function_privilege('anon', f::oid, 'EXECUTE')
       OR has_function_privilege('authenticated', f::oid, 'EXECUTE')
       OR NOT has_function_privilege('service_role', f::oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'STOP: legacy RPC grants mismatch: %', f;
    END IF;
  END LOOP;
END;
$postcheck$;

COMMIT;
