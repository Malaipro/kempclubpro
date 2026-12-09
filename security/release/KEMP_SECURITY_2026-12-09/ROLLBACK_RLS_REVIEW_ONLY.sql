-- KEMP-SECURITY-07
-- RLS ROLLBACK DRAFT — 2026-12-09
-- Source: verified production pg_policies, KEMP project.
-- DANGEROUS: restores former public participant-data access.
-- NOT approved for production. Review and test first.

BEGIN;

DROP POLICY IF EXISTS "KEMP05 own or admin profiles"
  ON public.public_profiles;

DROP POLICY IF EXISTS "KEMP05 own leaderboard"
  ON public.leaderboard;

CREATE POLICY "Public can read public profiles"
  ON public.public_profiles FOR SELECT TO PUBLIC
  USING (true);

CREATE POLICY "Anon can view leaderboard via public_profiles"
  ON public.leaderboard FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.public_profiles
      WHERE public_profiles.user_id = leaderboard.user_id
    )
  );

CREATE POLICY "Authenticated users can view public leaderboard entries"
  ON public.leaderboard FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = leaderboard.user_id
        AND profiles.leaderboard_visible = true
    )
    OR user_id = auth.uid()
  );

CREATE POLICY "Public can view Cooper test results for club residents"
  ON public.cooper_test_results FOR SELECT TO PUBLIC
  USING (
    verified = true
    AND EXISTS (
      SELECT 1 FROM public.public_profiles
      WHERE public_profiles.user_id = cooper_test_results.user_id
        AND public_profiles.participant_status = 'club_resident'
    )
  );

CREATE POLICY "Public can view Cooper test results for intensive active partic"
  ON public.cooper_test_results FOR SELECT TO PUBLIC
  USING (
    verified = true
    AND EXISTS (
      SELECT 1 FROM public.public_profiles
      WHERE public_profiles.user_id = cooper_test_results.user_id
        AND public_profiles.participant_status = 'intensive_active'
    )
  );

CREATE POLICY "Public can view verified Cooper test results for visible partic"
  ON public.cooper_test_results FOR SELECT TO PUBLIC
  USING (
    verified = true
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = cooper_test_results.user_id
        AND profiles.approved = true
        AND COALESCE(profiles.leaderboard_visible, true) = true
        AND COALESCE(profiles.profile_private, false) = false
    )
  );

CREATE POLICY "Public can view crash tests of approved participants"
  ON public.crash_tests FOR SELECT TO anon, authenticated
  USING (
    verified = true AND public.is_public_participant(user_id)
  );

CREATE POLICY "Public can view totems of approved participants"
  ON public.user_totems FOR SELECT TO anon, authenticated
  USING (public.is_public_participant(user_id));

-- Remove newly introduced RPC if rolling back the whole release.
DROP FUNCTION IF EXISTS public.get_kemp_private_leaderboard();

-- Safety lock: do not persist.
ROLLBACK;
