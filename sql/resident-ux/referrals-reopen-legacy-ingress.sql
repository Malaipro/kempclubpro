-- Use before temporarily rolling back the Join UI. Keep RPC validation and all guards.
BEGIN;
SET LOCAL lock_timeout = '4s';
LOCK TABLE public.referral_leads IN ACCESS EXCLUSIVE MODE;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM pg_trigger
    WHERE tgrelid = 'public.referral_leads'::regclass AND tgname = 'trg_bridge_legacy_referral_submit'
      AND tgenabled IN ('O','A')
      AND tgfoid = 'resident_referral_private.bridge_legacy_submit()'::regprocedure
  ) THEN RAISE EXCEPTION 'Legacy referral ingress requires an enabled RPC bridge'; END IF;
END;
$$;
GRANT INSERT (referrer_user_id,referral_code,name,phone,telegram,comment,status,bonus_awarded)
ON public.referral_leads TO anon, authenticated;
COMMIT;
