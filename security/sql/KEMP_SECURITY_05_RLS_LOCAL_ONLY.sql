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

BEGIN;

DO $precheck$
DECLARE
  v_count integer;
BEGIN
  IF current_database() <> 'kemp_security_test' THEN
    RAISE EXCEPTION
      'STOP: KEMP_SECURITY_05 is LOCAL ONLY';
  END IF;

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

COMMIT;
