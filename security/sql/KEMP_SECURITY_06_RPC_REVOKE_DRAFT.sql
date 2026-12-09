-- KEMP-SECURITY-06
-- DRAFT ONLY. NOT APPROVED FOR PRODUCTION.
-- Requires external Telegram integration compatibility check.
--
-- Security goal:
-- Restrict three legacy SECURITY DEFINER functions.
-- Preserve service_role access.

BEGIN;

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

ROLLBACK;
