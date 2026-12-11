-- KEMP-SECURITY-06
-- EMERGENCY ROLLBACK DRAFT
-- NOT APPROVED FOR PRODUCTION.
--
-- Restores previously observed EXECUTE grants.
-- WARNING: Restores potentially unsafe public access.
-- Use only after explicit authorization.

BEGIN;

GRANT EXECUTE ON FUNCTION
  public.get_profile_for_user(text)
TO PUBLIC, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
  public.get_rating_for_user(text)
TO PUBLIC, authenticated, service_role;

GRANT EXECUTE ON FUNCTION
  public.get_public_rating_breakdown(uuid[])
TO anon, authenticated, service_role;

-- Draft protection: do not persist changes.
ROLLBACK;
